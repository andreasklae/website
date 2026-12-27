// What polished things in this room have to reflect.

import {
  BackSide, BoxGeometry, CanvasTexture, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, SRGBColorSpace,
} from 'three'

const made = new WeakMap()

/**
 * A tiny warm room, filtered once into a reflection map. Only brass, enamel
 * and chrome use it: as the whole scene's environment it would be read for
 * every pixel of plaster, which reflects nothing.
 */
export function shineOf(gl) {
  if (made.has(gl)) return made.get(gl)
  const scene = new Scene()
  const box = new BoxGeometry(1, 1, 1)
  const put = (colour, power, scale, position, side) => {
    const m = new MeshBasicMaterial({ ...(side ? { side } : {}) })
    m.color.set(colour).multiplyScalar(power)
    const mesh = new Mesh(box, m)
    mesh.scale.set(...scale)
    mesh.position.set(...position)
    scene.add(mesh)
  }
  put('#5a4630', 0.35, [12, 8, 12], [0, 0, 0], BackSide)
  put('#ffcf98', 7, [1.6, 0.3, 1.6], [1.5, 3.4, 1])
  put('#ffbe80', 2.2, [0.2, 3, 4], [5.6, 0.6, 0])
  put('#8fa9d8', 1.6, [0.2, 2.6, 1.8], [-5.6, 1, 2])
  put('#8a5c33', 0.9, [11, 0.2, 11], [0, -3.8, 0])
  const pmrem = new PMREMGenerator(gl)
  const texture = pmrem.fromScene(scene, 0.03).texture
  pmrem.dispose()
  box.dispose()
  made.set(gl, texture)
  return texture
}

/** The halo of a bare bulb: a hot core and a long soft skirt. */
export function glowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (let i = 0; i <= 12; i++) {
    const r = i / 12
    g.addColorStop(r, `rgba(255,255,255,${(Math.pow(1 - r, 3.4) * 0.9).toFixed(4)})`)
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  return t
}

/** The inside of the shade: brightest up by the bulb, falling off to the rim. */
export function bowlTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 4
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, 64)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.55, '#e2d3bd')
  g.addColorStop(1, '#a08a6c')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 4, 64)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  return t
}
