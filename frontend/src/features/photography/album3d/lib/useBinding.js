import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial, Vector2, Vector4 } from 'three'
import { inRoom } from './roomLight'
import { useClothTexture } from './useClothTexture'
import { weaveNormal } from './surfaces'

/**
 * Bookcloth: matt, with the weave standing up out of it. The cover is the same
 * cloth with a photograph pasted on, and the photograph is smooth: `gloss` is the
 * roughness of whatever is mounted on it, a print's or a paper label's.
 */
function clothMaterial(repeat, gloss = null) {
  const print = { value: new Vector4(2, 2, 2, 2) }
  const material = new MeshStandardMaterial({
    normalMap: weaveNormal(repeat), normalScale: new Vector2(0.42, 0.42), roughness: 0.86, metalness: 0,
  })
  if (gloss === null) return inRoom(material)
  material.userData.print = print
  return inRoom(material, {
    key: `cover:${gloss}`,
    apply(shader) {
      shader.uniforms.uPrint = print
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vCoverUv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoverUv = uv;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec4 uPrint;\nvarying vec2 vCoverUv;')
        .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
          vec2 inPrint = step( uPrint.xy, vCoverUv ) * step( vCoverUv, uPrint.zw );
          float print = inPrint.x * inPrint.y;
          roughnessFactor = mix( roughnessFactor, ${gloss.toFixed(2)}, print );`)
        .replace('#include <normal_fragment_maps>', /* glsl */ `
          vec3 smoothNormal = normal;
          #include <normal_fragment_maps>
          normal = normalize( mix( normal, smoothNormal, print ) );`)
    },
  })
}

const DEFAULT_CLOTH = '#332e27'

/** The materials an album is bound in: `[cover, cloth]` and `[spine, cloth]`. */
export function useBinding({ colours, albumId, cover, spineTexture }) {
  const swatch = useClothTexture(colours?.cloth || DEFAULT_CLOTH, `${albumId}-binding`)

  const made = useMemo(() => {
    const cloth = clothMaterial([6, 6])
    const art = clothMaterial([12, 16], 0.36)
    const spine = clothMaterial([3.2, 16], 0.8)
    const fold = inRoom(new MeshStandardMaterial({ color: '#8f8471', roughness: 1 }))
    return { cloth, art, spine, fold, board: [art, cloth], back: [spine, cloth] }
  }, [])

  useEffect(() => {
    made.cloth.map = swatch
    made.art.map = cover?.texture ?? swatch
    made.spine.map = spineTexture ?? swatch
    if (spineTexture?.userData.label) made.spine.userData.print.value.set(...spineTexture.userData.label)
    if (cover?.print) made.art.userData.print.value.set(...cover.print)
    for (const m of [made.cloth, made.art, made.spine]) m.needsUpdate = true
  }, [made, swatch, cover, spineTexture])

  useEffect(() => () => { made.cloth.dispose(); made.art.dispose(); made.spine.dispose(); made.fold.dispose() }, [made])

  return useMemo(() => ({ board: made.board, spine: made.back, fold: made.fold }), [made])
}
