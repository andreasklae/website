import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, LinearFilter, Object3D, SRGBColorSpace } from 'three'
import { lampLevel } from '../lib/lampLevel'
import { useMotion } from '../lib/motion'

/** A tall window, four panes by three, with the sky a little uneven beyond it. */
function windowTexture() {
  const s = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, s, s)
  ctx.filter = 'blur(2.5px)'
  const [cols, rows, x0, y0, w, h, bar] = [3, 4, 62, 26, 132, 204, 7]
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const v = 205 + ((c * 37 + r * 53) % 50)
      ctx.fillStyle = `rgb(${v},${v},${v})`
      const pw = w / cols
      const ph = h / rows
      ctx.fillRect(x0 + c * pw + bar / 2, y0 + r * ph + bar / 2, pw - bar, ph - bar)
    }
  }
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.minFilter = t.magFilter = LinearFilter
  t.generateMipmaps = false
  return t
}

/**
 * The night outside, through a window behind the viewer.
 *
 * It is what there is to see by before the lamp comes on, and what is left
 * when you switch it off. Beside a lit bulb it all but disappears, because
 * that is what an eye does.
 */
export default function Moonlight() {
  const light = useRef()
  const was = useRef(-1)
  const map = useMemo(windowTexture, [])
  const target = useMemo(() => {
    const o = new Object3D()
    o.position.set(-1.1, 0.5, -1.8)
    o.updateMatrixWorld()
    return o
  }, [])
  useEffect(() => () => map.dispose(), [map])

  useMotion(() => {
    if (was.current === lampLevel.value || !light.current) return false
    was.current = lampLevel.value
    light.current.intensity = 520 * (1 - 0.93 * Math.min(1, lampLevel.value))
    return true
  })

  return (
    <spotLight
      ref={light} target={target} map={map} color="#9db9ec" intensity={520}
      position={[5.2, 5.4, 12]} angle={0.42} penumbra={0.2} decay={2} distance={0}
    />
  )
}
