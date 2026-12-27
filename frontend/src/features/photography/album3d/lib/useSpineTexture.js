import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { paintSpine } from './spineCanvas'
import { ensureFonts } from './fonts'
import { PAGE_HEIGHT } from './dimensions'

/**
 * The spine label, shared by the shelved block and the bound album, so the two
 * are indistinguishable at the moment one takes over from the other.
 */
export function useSpineTexture(album, language, index = 0, depth = 0.3) {
  const invalidate = useThree((s) => s.invalidate)
  const spine = useMemo(() => {
    const canvas = document.createElement('canvas')
    const label = paintSpine(canvas, album, { language, index, aspect: depth / PAGE_HEIGHT })
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    texture.anisotropy = 8
    texture.userData.label = label
    return { canvas, texture }
  }, [album, index, depth])

  // Webfonts land after the first paint; redo it once they have.
  useEffect(() => {
    let cancelled = false
    ensureFonts().then(() => {
      if (cancelled) return
      paintSpine(spine.canvas, album, { language, index, aspect: depth / PAGE_HEIGHT })
      spine.texture.needsUpdate = true
      invalidate()
    })
    return () => { cancelled = true }
  }, [spine, album, language, index, depth, invalidate])

  useEffect(() => () => {
    spine.texture.dispose()
    spine.canvas.width = spine.canvas.height = 1
  }, [spine])

  return spine.texture
}
