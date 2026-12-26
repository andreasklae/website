// The desk lamp: a green glass trough on a turned brass foot.
//
// Origin at the middle of the foot, on the desk. It faces +z.

import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Float32BufferAttribute, LatheGeometry,
  Matrix4, SRGBColorSpace, SphereGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { Assembly } from '../../photography/album3d/lib/assemble.js'

/** Half the length of the glass, how deep it is, and how it is hung. */
export const GLASS_SHADE = { half: 0.68, radius: 0.33, y: 1.74, tilt: 0.3 }

/** Turned toward the keyboard and the middle of the desk. */
export const YAW = -0.34

/** How far round the glass goes, from straight up. A little past level. */
const ROUND = 1.72

/** The trough: a half pipe whose ends are rounded off. `inset` makes the lining. */
export function shadeGeometry(inset = 0, long = 40, across = 28) {
  const { half, radius } = GLASS_SHADE
  const position = []
  const uv = []
  const index = []
  for (let i = 0; i <= long; i++) {
    // Closer together toward the ends, where it curves.
    const u = Math.sin((i / long - 0.5) * Math.PI)
    const r = (radius - inset) * Math.max(0, 1 - Math.abs(u) ** 7) ** (1 / 2.6)
    for (let j = 0; j <= across; j++) {
      const a = (j / across - 0.5) * 2 * ROUND
      position.push(u * (half - inset), Math.cos(a) * r, Math.sin(a) * r)
      uv.push((u + 1) / 2, j / across)
    }
  }
  const row = across + 1
  for (let i = 0; i < long; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * row + j
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/**
 * The foot, and apart from it the stem, the yoke that holds the glass and the
 * chain. Those are thin and close to the bulb, so their shadows would be wide
 * smears with nothing in them; only the foot throws one.
 */
export function brass() {
  let build = new Assembly()
  const lathe = (points, y = 0) => {
    const g = new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), 48)
    build.add(g, new Matrix4().makeTranslation(0, y, 0))
    g.dispose()
  }
  const tube = (points, radius, segments = 24) => {
    const g = new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), segments, radius, 12)
    build.add(g)
    g.dispose()
  }
  const ball = (r, x, y, z) => {
    const g = new SphereGeometry(r, 20, 14)
    build.add(g, new Matrix4().makeTranslation(x, y, z))
    g.dispose()
  }

  lathe([
    [0, 0], [0.46, 0], [0.475, 0.02], [0.47, 0.045], [0.42, 0.075], [0.36, 0.088], [0.35, 0.105],
    [0.33, 0.108], [0.25, 0.15], [0.16, 0.18], [0.115, 0.2], [0.085, 0.24], [0.07, 0.3], [0.075, 0.33],
    [0.1, 0.345], [0.1, 0.36], [0.09, 0.37], [0.125, 0.41], [0.142, 0.455], [0.142, 0.475], [0.125, 0.52],
    [0.09, 0.555], [0.06, 0.575], [0.06, 0.61], [0.072, 0.62], [0.05, 0.65], [0.03, 0.665], [0, 0.67],
  ])

  const foot = build.build()
  build = new Assembly()

  const { half, y } = GLASS_SHADE
  const end = half + 0.05
  // Up from the foot, leaning back, and round behind the glass to both its ends.
  tube([[0, 0.62, 0], [0, 1.05, -0.12], [0, y - 0.24, -0.36], [0, y - 0.1, -0.47]], 0.026)
  tube([
    [-end, y, 0], [-end - 0.03, y, -0.1], [-end + 0.02, y - 0.05, -0.32], [-end + 0.2, y - 0.1, -0.46],
    [0, y - 0.1, -0.47],
    [end - 0.2, y - 0.1, -0.46], [end - 0.02, y - 0.05, -0.32], [end + 0.03, y, -0.1], [end, y, 0],
  ], 0.022, 60)
  for (const s of [-1, 1]) { ball(0.045, s * end, y, 0); ball(0.028, s * (end + 0.045), y, 0) }
  ball(0.04, 0, y - 0.1, -0.47)

  // The chain, which hangs in front of the bulb.
  tube([[-0.34, y - 0.02, 0.06], [-0.34, y - 0.3, 0.06], [-0.34, y - 0.56, 0.06]], 0.0065, 8)
  const pull = new LatheGeometry([[0, 0], [0.018, 0.004], [0.02, 0.02], [0.018, 0.09], [0.008, 0.1], [0, 0.1]].map(([r, h]) => new Vector2(r, h)), 14)
  build.add(pull, new Matrix4().makeTranslation(-0.34, y - 0.65, 0.06))
  pull.dispose()
  return { foot, stem: build.build() }
}

/** The glass with the bulb behind it: brightest over the bulb, deep at the rim. */
export function litGlass() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const down = ctx.createLinearGradient(0, 0, 0, 128)
  for (const [at, c] of [[0, '#012a08'], [0.3, '#06501a'], [0.55, '#0a5a18'], [1, '#012a08']]) down.addColorStop(at, c)
  ctx.fillStyle = down
  ctx.fillRect(0, 0, 256, 128)
  ctx.globalCompositeOperation = 'lighter'
  // Toward the front, which is the side that is seen. The canvas is upside down.
  ctx.setTransform(1, 0, 0, 0.5, 128, 38)
  const hot = ctx.createRadialGradient(0, 0, 0, 0, 0, 104)
  for (const [at, c] of [[0, 'rgba(225,235,70,1)'], [0.3, 'rgba(150,205,40,0.75)'], [0.65, 'rgba(50,120,20,0.35)'], [1, 'rgba(10,50,10,0)']]) hot.addColorStop(at, c)
  ctx.fillStyle = hot
  ctx.fillRect(-128, -160, 256, 320)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  return t
}

/** How its light is made, standing at `foot`: see LampLight. */
export function deskLamp(foot) {
  const turn = new Matrix4().makeRotationY(YAW)
  const at = new Vector3(0, GLASS_SHADE.y - 0.02, 0.02).applyMatrix4(turn)
  const up = new Vector3(0, Math.cos(GLASS_SHADE.tilt), -Math.sin(GLASS_SHADE.tilt)).applyMatrix4(turn)
  return {
    position: [foot[0] + at.x, foot[1] + at.y, foot[2] + at.z],
    // Much nearer to what it lights than the other one is. Its light also falls
    // off more slowly than one bulb's would: the white lining and the pale wood
    // pass it on, and that is what reaches the far end of a real desk.
    candela: 12.5,
    decay: 1.35,
    bulb: 0.085,
    axis: up.toArray(),
    rim: [-0.12, 0.12],
  }
}
