// The monitor, the keyboard and the desk, as solids.

import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, LatheGeometry, Matrix4, TubeGeometry, Vector2, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { grain } from '../../photography/album3d/lib/joinery.js'
import { seeded } from '../../photography/album3d/lib/material.js'
import { FLOOR_Y } from '../../photography/album3d/lib/room.js'
import { DESK } from './desk.js'
import { BLOCK, KEYS, PITCH, SHEET } from './keys.js'
import { RIM, SCREEN } from './screen.js'
import { loft, ring } from './solids.js'

const CASE = '#d3c8aa'
const BODY = '#c6bb9c'
const SLOT = '#4b4538'

const at = (x, y, z) => new Matrix4().makeTranslation(x, y, z)

/** Puts parts into an assembly and throws the pattern away. */
const builder = () => {
  const build = new Assembly()
  const put = (g, m, colour, uv) => { build.add(g, m, colour, uv); g.dispose() }
  return {
    build,
    put,
    box: (w, h, d, x, y, z, colour, r = 0) =>
      put(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new BoxGeometry(w, h, d), at(x, y, z), colour),
  }
}

/**
 * The monitor, built round the middle of the glass, which is the origin and
 * faces +z: a thick front frame, a narrower body with vents down its sides, and
 * the tube tapering away behind.
 */
export function monitor() {
  const { build, put, box } = builder()
  const y = -0.05
  const o = { y, n: 8 }
  const [w, h, r] = [SCREEN.w + RIM.seen * 2, SCREEN.h + RIM.seen * 2, SCREEN.radius + RIM.seen]
  put(loft([
    ring(2.14, 1.8, 0.1, -0.42, o), ring(2.2, 1.86, 0.11, -0.38, o),
    ring(2.2, 1.86, 0.11, 0.03, o), ring(2.19, 1.85, 0.11, 0.062, o), ring(2.165, 1.825, 0.105, 0.088, o),
    ring(2.12, 1.78, 0.09, 0.102, o), ring(2.06, 1.72, 0.07, 0.106, o),
    // Down into the opening, a slope rather than a step.
    ring(1.8, 1.4, 0.1, 0.1, { n: 8 }), ring(1.775, 1.375, 0.1, 0.092, { n: 8 }), ring(1.755, 1.355, 0.1, 0.075, { n: 8 }),
    ring(w + 0.04, h + 0.04, r + 0.01, 0.014, { n: 8 }), ring(w, h, r, 0.004, { n: 8 }),
  ], [true, false]), at(0, 0, 0), CASE)

  const b = { y: y + 0.01, n: 6 }
  put(loft([
    ring(1.0, 0.82, 0.1, -2.02, b), ring(1.08, 0.9, 0.12, -1.98, b), ring(1.42, 1.18, 0.14, -1.62, b),
    ring(1.86, 1.54, 0.13, -1.26, b), ring(1.95, 1.62, 0.12, -1.16, b), ring(1.98, 1.65, 0.11, -1.06, b),
    ring(1.98, 1.65, 0.11, -0.36, b),
  ], [true, false]), at(0, 0, 0), BODY)

  // Vents, down both sides and across the top.
  for (const s of [-1, 1]) {
    box(0.02, 1.34, 0.34, s * 0.985, y, -0.66, SLOT)
    for (let i = 0; i < 15; i++) box(0.045, 0.056, 0.36, s * 0.99, y - 0.63 + i * 0.09, -0.66, CASE, 0.012)
  }
  for (let i = 0; i < 9; i++) box(0.03, 0.008, 0.5, -0.56 + i * 0.14, y + 0.836, -0.74, SLOT)

  // The switch, its light, and where the maker's name would be.
  box(0.13, 0.055, 0.03, 0.88, -0.855, 0.108, BODY, 0.012)
  box(0.045, 0.018, 0.012, 0.75, -0.855, 0.106, '#7dbb74')
  box(0.24, 0.05, 0.01, -0.85, -0.855, 0.106, '#9c927a', 0.004)
  return build.build()
}

/** What it swivels on. Origin on the desk, under the middle of the glass. */
export function stand() {
  const { build, put } = builder()
  const flat = new Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0, -0.74)
  put(loft([
    ring(1.42, 1.3, 0.12, 0, { n: 6 }), ring(1.44, 1.32, 0.12, 0.02, { n: 6 }), ring(1.42, 1.3, 0.12, 0.07, { n: 6 }),
    ring(1.3, 1.16, 0.1, 0.11, { n: 6 }), ring(1.24, 1.1, 0.1, 0.115, { n: 6 }),
  ]), flat, BODY)
  put(new CylinderGeometry(0.5, 0.42, 0.44, 36), at(0, 0.3, -0.74), CASE)
  return build.build()
}

/** How the keyboard slopes, and how far its keys stand off the desk. */
const SLOPE = 0.075

/** The keyboard, its front edge toward +z, resting on y = 0. */
export function keyboard() {
  const { build } = builder()
  // Plain white, for every face that has nothing printed on it.
  const blank = [(SHEET.cols - 0.5) / SHEET.cols, 0.5 / SHEET.rows]
  const plain = (g) => { for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setXY(i, ...blank) }
  const put = (g, m, colour, uv = plain) => { build.add(g, m, colour, uv); g.dispose() }
  const lean = new Matrix4().makeRotationX(SLOPE).setPosition(0, 0.1, 0)
  const on = (m) => lean.clone().multiply(m)
  const W = BLOCK.w * PITCH + 0.2
  const D = 1.0
  put(new RoundedBoxGeometry(W, 0.13, D, 4, 0.045), lean, CASE)
  const keysZ = 0.09
  put(new BoxGeometry(BLOCK.w * PITCH + 0.03, 0.012, BLOCK.h * PITCH + 0.03), on(at(0, 0.062, keysZ)), '#7f7660')
  // Strip along the back, with three lights.
  for (let i = 0; i < 3; i++) put(new BoxGeometry(0.03, 0.006, 0.012), on(at(0.86 + i * 0.1, 0.067, -0.37)), i ? '#5d6651' : '#8fd07f')

  const flat = new Matrix4().makeRotationX(-Math.PI / 2)
  KEYS.forEach(({ x, y, w, h, tone }, i) => {
    const kw = w * PITCH - 0.006
    const kh = h * PITCH - 0.006
    const o = { n: 2 }
    const g = loft([
      ring(kw, kh, 0.01, 0, o), ring(kw - 0.012, kh - 0.012, 0.012, 0.04, o),
      ring(kw - 0.024, kh - 0.026, 0.014, 0.068, { ...o, y: 0.003 }), ring(kw - 0.034, kh - 0.036, 0.012, 0.073, { ...o, y: 0.003 }),
    ], [false, true], 0.9)
    const col = i % SHEET.cols
    const line = Math.floor(i / SHEET.cols)
    const printed = (geo) => {
      const p = geo.attributes.position
      const uv = geo.attributes.uv
      for (let k = 0; k < p.count; k += 3) {
        const top = Math.min(p.getZ(k), p.getZ(k + 1), p.getZ(k + 2)) > 0.07
        for (let j = k; j < k + 3; j++) {
          if (!top) { uv.setXY(j, ...blank); continue }
          const u = Math.min(0.97, (p.getX(j) + kw / 2) / PITCH)
          const v = Math.min(0.97, (kh / 2 - p.getY(j)) / PITCH)
          uv.setXY(j, (col + u) / SHEET.cols, 1 - (line + v) / SHEET.rows)
        }
      }
    }
    const place = at((x + w / 2 - BLOCK.w / 2) * PITCH, 0.068, (y + h / 2 - BLOCK.h / 2) * PITCH + keysZ)
    put(g, on(place.multiply(flat)), tone === 'grey' ? '#b1a78c' : '#e6dfcb', printed)
  })
  put(new RoundedBoxGeometry(0.1, 0.05, 0.1, 3, 0.012), at(0.5, 0.12, -0.5), SLOT)
  return build.build()
}

/** Flex, from one end to the other along the desk. */
export function cable(points, colour, radius = 0.022) {
  const build = new Assembly()
  const g = new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 60, radius, 8)
  build.add(g, new Matrix4(), colour)
  g.dispose()
  return build.build()
}

/**
 * The desk: `wood`, and the `brass` knobs on its drawers. Origin at the left
 * end, against the wall, on the floor.
 */
export function desk() {
  const rnd = seeded(7)
  const { build, put } = builder()
  const metal = new Assembly()
  // No two boards take the stain alike.
  const stain = () => { const k = 0.9 + rnd() * 0.16; return [k, k * (0.97 + rnd() * 0.03), k * 0.97] }
  const plank = (w, h, d, x, y, z, along, r = 0.016) =>
    put(new RoundedBoxGeometry(w, h, d, 3, r), at(x, y, z), '#ffffff', grain(along, [rnd(), rnd()], stain()))

  const { w: W, depth: D, board } = DESK
  const height = DESK.top - FLOOR_Y
  const boards = 5
  // Held at each end by a board running the other way, as a wide top has to be.
  const end = 0.42
  const each = D / boards
  for (let i = 0; i < boards; i++) plank(W - end * 2 - 0.006, board, each - 0.003, W / 2, height - board / 2, each * (i + 0.5), 'x')
  for (const x of [end / 2, W - end / 2]) plank(end, board, D, x, height - board / 2, D / 2, 'z', 0.03)

  const under = height - board
  const inset = 0.16
  const leg = 0.34
  for (const x of [inset + leg / 2, W - inset - leg / 2]) {
    for (const z of [inset + leg / 2, D - inset - leg / 2]) {
      // Square at the top, where the rails go in, and tapering below them.
      const g = loft([
        ring(0.2, 0.2, 0.02, 0, { n: 2 }), ring(leg, leg, 0.02, under - 0.85, { n: 2 }), ring(leg, leg, 0.02, under, { n: 2 }),
      ], [true, false])
      g.rotateX(-Math.PI / 2)
      put(g, at(x, 0, z), '#ffffff', grain('y', [rnd(), rnd()], stain()))
    }
  }
  // Rails, and three drawers in the front one.
  const rail = 0.72
  const face = D - inset - 0.1
  const inner = W - 2 * (inset + leg)
  plank(inner + 0.02, rail, 0.07, W / 2, under - rail / 2, inset + 0.12, 'x')
  for (const x of [inset + 0.14, W - inset - 0.14]) plank(0.07, rail, D - 2 * (inset + leg) + 0.02, x, under - rail / 2, D / 2, 'z')
  plank(inner + 0.02, 0.09, 0.09, W / 2, under - 0.045, face, 'x')
  plank(inner + 0.02, 0.09, 0.09, W / 2, under - rail + 0.045, face, 'x')
  const widths = [0.3, 0.4, 0.3]
  let x = W / 2 - inner / 2
  const knob = new LatheGeometry([[0, 0], [0.045, 0], [0.045, 0.01], [0.02, 0.02], [0.02, 0.05], [0.05, 0.075], [0.062, 0.1], [0.05, 0.122], [0, 0.13]].map(([r, h]) => new Vector2(r, h)), 24)
  for (const share of widths) {
    const w = inner * share
    plank(0.08, rail, 0.09, x, under - rail / 2, face, 'y')
    plank(w - 0.105, rail - 0.2, 0.08, x + w / 2, under - rail / 2, face + 0.012, 'x', 0.014)
    for (const k of w > 2.6 ? [-0.28, 0.28] : [0]) {
      metal.add(knob, new Matrix4().makeRotationX(Math.PI / 2).setPosition(x + w / 2 + k * w, under - rail / 2, face + 0.05))
    }
    x += w
  }
  plank(0.08, rail, 0.09, x, under - rail / 2, face, 'y')
  knob.dispose()
  return { wood: build.build(), brass: metal.build() }
}
