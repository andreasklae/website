// KV Sortland, W342, as a model in a bottle.
//
// Taken from photographs of her and of her sister ship KV Bergen (they are
// listed in docs/3D-ROOM-PLAN.md): the plating leaning out over the water at the
// bow, the opening in her side with the small boat in it, the bridge with
// windows all round, the lattice mast and its white domes, and the long low
// working deck. In metres: x from the stern forward, y up from the waterline,
// z to starboard. What is flat on her sides is painted; the rest is shape.

import {
  BoxGeometry, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, Vector3,
} from 'three'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { loft, ring, skin, solid } from './solids.js'

export const LENGTH = 93
const BEAM = 16.6
/** Top of the painted side view. Above it everything is one colour. */
const TOP = 20

/** The sheet her sides are painted on: starboard above, port below, plain at the foot. */
export const PAINT = { w: 1860, h: 900, side: 400 }

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Where the stem is at a height: far forward at the deck, well back at the water. */
const stem = (y) => 86.3 + 6.7 * (Math.max(y, 0) / 9) ** 1.7
/** Half her breadth at a place and a height. */
export function halfBeam(x, y) {
  const ahead = Math.max(0, stem(y) - x)
  // Fuller at the deck than at the waterline: that is the flare.
  const fine = 34 - 12 * smooth(0, 9, y)
  const bow = Math.min(1, ahead / fine) ** (0.95 - 0.4 * smooth(0, 9, y))
  const stern = x < 4 ? 0.72 + 0.28 * Math.sqrt(1 - (1 - x / 4) ** 2) : 1
  return (BEAM / 2) * Math.sin((Math.PI / 2) * Math.min(1, bow)) * stern
}
/** The top of the hull: low aft, then up a step, and level to the bow. */
export const sheer = (x) => (x < 41.6 ? 4.6 + 1.4 * smooth(31, 40, x) : 9 + 0.3 * smooth(70, 93, x))

function hull() {
  const stations = []
  for (let i = 0; i <= 30; i++) stations.push((i / 30) * 41.6)
  stations.push(41.61)
  for (let i = 1; i <= 44; i++) stations.push(41.61 + (i / 44) * 51.7)
  const heights = 14
  const side = (s) => stations.map((x0) => {
    const row = []
    for (let k = 0; k <= heights; k++) {
      const y = -1.2 + (k / heights) * (sheer(x0) + 1.2)
      // Forward of the working deck the stations fan out to follow the stem.
      const x = x0 <= 41.61 ? x0 : 41.61 + ((x0 - 41.61) / 51.7) * (stem(y) - 41.61)
      row.push([x, y, s * halfBeam(x, y)])
    }
    return row
  })
  const starboard = side(1)
  const port = side(-1).map((row) => row.reverse())
  const last = (row) => row[row.length - 1]
  // The decks: across from one side's top to the other's.
  const deck = stations.map((_, i) => {
    const a = last(starboard[i])
    const b = port[i][0]
    return [a, [a[0], a[1], (a[2] + b[2]) / 2], b]
  })
  const transom = [starboard[0], port[0]].map((row) => [row.map(([, y]) => [0, y, 0]), row])
  const made = { position: [], normal: [] }
  for (const rows of [starboard, port, deck, ...transom]) skin([...rows].reverse(), { crease: 0.6 }, made)
  return solid(made)
}

/** Lays the side view on from the side, and plain grey on anything else. */
function project(g, plain) {
  const p = g.attributes.position
  const n = g.attributes.normal
  const uv = g.attributes.uv
  const { h, side } = PAINT
  for (let k = 0; k < p.count; k += 3) {
    // By the triangle, so that none is stretched between two parts of the sheet.
    let up = 0
    let z = 0
    let high = -Infinity
    for (let i = k; i < k + 3; i++) {
      up += Math.abs(n.getY(i)); z += n.getZ(i) * 3 + p.getZ(i) / BEAM
      high = Math.max(high, p.getY(i))
    }
    const flat = plain || up / 3 > 0.8 || high > TOP
    const row = z >= 0 ? 0 : 1
    for (let i = k; i < k + 3; i++) {
      if (flat) { uv.setXY(i, 0.5, 20 / h); continue }
      const v = Math.min(1, Math.max(0, (p.getY(i) + 1.2) / (TOP + 1.2)))
      uv.setXY(i, Math.min(0.999, Math.max(0.001, p.getX(i) / LENGTH)), 1 - ((row + 1 - v) * (side - 2) + 1) / h)
    }
  }
}

export function ship() {
  const build = new Assembly()
  const add = (g, colour = '#ffffff', plain = false) => {
    build.add(g, new Matrix4(), colour, (made) => project(made, plain))
    g.dispose()
  }
  const upright = new Matrix4().makeRotationX(-Math.PI / 2)
  /** A deckhouse: rounded rectangles [length, breadth, corner, height, middle]. */
  const house = (rings, colour, plain) =>
    add(loft(rings.map(([l, b, r, y, x]) => ring(l, b, r, y, { x, n: 4 }))).applyMatrix4(upright), colour, plain)
  const box = (l, h, b, x, y, z, colour, turn = 0) => {
    const g = new BoxGeometry(l, h, b)
    if (turn) g.rotateZ(turn)
    add(g.translate(x, y, z), colour, true)
  }
  const up = new Vector3(0, 1, 0)
  const rod = (from, to, r, colour = '#eef0ee', r2 = r) => {
    const a = new Vector3(...from)
    const d = new Vector3(...to).sub(a)
    const g = new CylinderGeometry(r2, r, d.length(), 6)
    g.applyQuaternion(new Quaternion().setFromUnitVectors(up, d.clone().normalize()))
    const m = a.addScaledVector(d, 0.5)
    add(g.translate(m.x, m.y, m.z), colour, true)
  }
  const ball = (r, x, y, z, colour = '#ffffff', squash = [1, 1, 1]) =>
    add(new SphereGeometry(r, 18, 12).scale(...squash).translate(x, y, z), colour, true)

  add(hull())
  ball(1.5, 87.5, -0.55, 0, '#26282b', [2.4, 0.75, 0.9])

  // The block amidships, flush with her sides, and the bridge on it.
  house([[27.4, 16.4, 1.6, 8.9, 55.3], [26.6, 16.2, 1.6, 12, 54.9], [25.2, 15.8, 1.8, 14, 54.6]])
  house([[17.2, 14, 2.2, 13.9, 57.4], [18.4, 15, 2.6, 15.9, 57.4], [18.9, 15.4, 2.8, 17.6, 57.5], [18.9, 15.4, 2.8, 17.9, 57.5]])
  house([[20.2, 16.4, 3, 17.9, 57.5], [20, 16.2, 3, 18.4, 57.5], [15, 11.5, 2.4, 19.3, 56.6]], '#f7f7f4', true)
  // Funnel, and the exhausts out of the top of it.
  house([[6, 6.4, 0.8, 5, 39.6], [5.6, 6, 0.8, 16.6, 39.6]], '#e9ebe8', true)
  house([[6, 6.4, 0.8, 16.6, 39.6], [6, 6.4, 0.8, 17.2, 39.6]], '#73787a', true)
  for (const [x, z] of [[38.4, 1.1], [39.6, -0.9], [40.8, 1]]) rod([x, 17, z], [x - 0.8, 19.2, z], 0.55, '#4a3a30')

  // The mast: four legs drawn in as they rise, and cross-pieces between them.
  const foot = [52.6, 19]
  house([[6, 5, 0.6, 18.8, 53], [3.4, 3.2, 0.5, 21.4, 52.6]], '#f1f2ef', true)
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const leg = ([a, b], y) => {
    const s = 1.5 - (y - foot[1]) * 0.105
    return [foot[0] + a * s, y, b * s]
  }
  for (const l of legs) rod(leg(l, 20), leg(l, 29), 0.17)
  for (const y of [22.6, 24.8, 27, 29]) {
    legs.forEach((l, i) => {
      rod(leg(l, y), leg(legs[(i + 1) % 4], y), 0.12)
      if (y < 28) rod(leg(l, y), leg(legs[(i + 1) % 4], y + 2.2), 0.09)
    })
  }
  box(4.6, 0.35, 0.5, 55, 25.2, 0, '#ffffff')
  box(3.2, 0.3, 0.45, 54.6, 23, 0, '#ffffff')
  rod([52.6, 29, 0], [52.6, 32.5, 0], 0.09)
  ball(1, 53.8, 29.3, 0)
  rod([61, 19, 0], [61, 21, 0], 0.4)
  ball(1.15, 61, 21.6, 0)
  ball(0.8, 57.6, 19.7, 3.4)
  for (const [x, z, h] of [[59.6, 2.6, 28], [60.4, -2.6, 28], [63, 2.6, 24.5]]) rod([x, 18.8, z], [x, h, z], 0.07)
  rod([65.4, 18.6, 0], [65.4, 23.5, 0], 0.22)

  // The gun, on the foredeck.
  house([[4.2, 4.2, 1, 9.2, 73.5], [3.8, 3.8, 1, 10.4, 73.5], [2.2, 2.4, 0.7, 11.6, 73.2]], '#e3e6e3', true)
  rod([74.6, 10.9, 0], [79.6, 11.6, 0], 0.17, '#8b9092')
  // Forward of it a low platform, and the dark lip round the bow.
  house([[7, 9, 1.4, 9.2, 81], [6.6, 8.6, 1.4, 10.2, 81]], '#e7e9e6', true)

  // Crane and winches on the working deck.
  box(4.5, 2.4, 5, 29, 6.4, 0, '#dfe2df')
  add(new CylinderGeometry(1.4, 1.4, 5, 14).rotateX(Math.PI / 2).translate(25.6, 6, 0), '#b7bcbd', true)
  rod([34, 5.5, -5], [34, 11, -5], 0.75, '#e8eae7')
  rod([34, 10.8, -5], [27.4, 12.4, -5], 0.5, '#e8eae7')
  rod([27.4, 12.4, -5], [24.4, 8.6, -5], 0.34, '#e8eae7')
  // Two rolls of life-rafts.
  for (const z of [-6.4, 6.4]) for (const x of [36, 34.4]) add(new CylinderGeometry(0.62, 0.62, 1.4, 12).rotateZ(Math.PI / 2).translate(x, 7.2, z), '#ffffff', true)

  // Rails: round the stern, and up along the bow.
  for (const s of [-1, 1]) {
    const run = (from, to, step, high, thick) => {
      let was = null
      for (let x = from; x <= to + 0.01; x += step) {
        const y = sheer(x)
        const z = s * (halfBeam(x, y) - 0.35)
        rod([x, y, z], [x, y + high, z], thick * 0.8)
        if (was) { rod(was, [x, y + high, z], thick) }
        was = [x, y + high, z]
      }
    }
    run(1.4, 30, 2.6, 1.7, 0.19)
    run(70, 88, 2.25, 1.1, 0.09)
  }
  const e = sheer(1.4)
  rod([1.4, e + 1.7, -halfBeam(1.4, e) + 0.35], [1.4, e + 1.7, halfBeam(1.4, e) - 0.35], 0.19)

  // The small boat in its opening, yellow with a black tube round it.
  ball(1, 51.4, 9.6, 8.6, '#2b2d30', [3.7, 0.62, 1.15])
  ball(1, 51.6, 10, 8.75, '#f2d21b', [3.3, 0.7, 1.05])
  box(1.1, 1, 0.9, 50.8, 10.8, 8.6, '#4a4d50')
  // The ensign.
  rod([1.6, 5, 0], [0.2, 9.4, 0], 0.1)
  box(3, 1.9, 0.1, -1.1, 8.3, 0, '#c4202f')
  box(3.04, 0.62, 0.14, -1.1, 8.3, 0, '#ffffff')
  box(0.6, 1.92, 0.14, -0.6, 8.3, 0, '#ffffff')
  box(3.06, 0.32, 0.18, -1.1, 8.3, 0, '#1b2c5c')
  box(0.3, 1.94, 0.18, -0.6, 8.3, 0, '#1b2c5c')
  return build.build()
}

/** Her sides, as seen from abeam. */
export function paintShip(ctx) {
  const { w, h, side } = PAINT
  ctx.fillStyle = '#c3c9c7'
  ctx.fillRect(0, 0, w, h)
  const k = w / LENGTH
  for (const port of [false, true]) {
    const base = port ? side : 0
    const X = (x) => x * k
    const Y = (y) => base + side - 1 - ((y + 1.2) / (TOP + 1.2)) * (side - 2)
    const rect = (x0, y0, x1, y1, c) => { ctx.fillStyle = c; ctx.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)) }
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, base, w, side)
    ctx.clip()
    const down = ctx.createLinearGradient(0, Y(14), 0, Y(0))
    down.addColorStop(0, '#c9cecb')
    down.addColorStop(1, '#b3bab9')
    ctx.fillStyle = down
    ctx.fillRect(0, base, w, side)
    rect(0, -1.2, 93, 0.35, '#1f2123')
    // Plating: a seam now and then, and rust below what drips.
    for (let x = 6; x < 90; x += 7.5) rect(x, 0.4, x + 0.06, 9, 'rgba(80,90,95,0.22)')
    for (const [x, y, d] of [[80.6, 3.2, 2.2], [84, 7.4, 2.6], [46, 6.8, 1.6], [66.5, 6.8, 1.4], [21, 3.4, 1.5], [78.2, 7, 1.1]]) {
      const g = ctx.createLinearGradient(0, Y(y), 0, Y(y - d))
      g.addColorStop(0, 'rgba(150,84,40,0.5)')
      g.addColorStop(1, 'rgba(150,84,40,0)')
      ctx.fillStyle = g
      ctx.fillRect(X(x), Y(y), 5, Y(y - d) - Y(y))
    }
    // The dark lip at the bow.
    rect(89.6, 8.25, 93, 9.6, '#4a443d')

    const strip = (x0, x1, y0, y1, windows) => {
      ctx.fillStyle = '#7d8587'
      ctx.beginPath()
      ctx.moveTo(X(x0), Y(y0)); ctx.lineTo(X(x1), Y(y0)); ctx.lineTo(X(x1 + 0.5), Y(y1)); ctx.lineTo(X(x0 + 0.8), Y(y1))
      ctx.fill()
      for (let i = 0; i < windows; i++) {
        const x = x0 + 1.6 + (i * (x1 - x0 - 2.6)) / windows
        rect(x, y0 + 0.3, x + 0.95, y1 - 0.3, '#22303a')
      }
    }
    strip(57.6, 77.6, 6.8, 8.2, 9)
    strip(57.9, 62.2, 9.8, 11.1, 2)
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#22303a'; ctx.beginPath(); ctx.arc(X(63.2 + i * 0.9), Y(10.4), 5, 0, 7); ctx.fill() }
    for (let i = 0; i < 15; i++) { ctx.fillStyle = '#3a4448'; ctx.beginPath(); ctx.arc(X(56 + i * 0.95), Y(4.9), 3, 0, 7); ctx.fill() }
    for (let i = 0; i < 9; i++) rect(8 + i * 2.4, 3, 9.3 + i * 2.4, 3.35, '#2a2d2f')

    // The bridge windows, all the way round.
    rect(47, 15.75, 69, 17.5, '#1d2a33')
    for (let x = 47; x < 69; x += 1.35) rect(x, 15.7, x + 0.16, 17.55, '#e8eae7')
    rect(47, 17.3, 69, 18, '#e8eae7')

    // The opening, to starboard, where the small boat hangs.
    if (!port) {
      ctx.fillStyle = '#17191b'
      ctx.beginPath()
      for (const [x, y] of [[45.6, 8.6], [45.6, 10.4], [48.4, 11.6], [49.8, 13.2], [53.6, 13.2], [55.6, 11.7], [57, 10.8], [55.8, 8.4], [53.6, 7.2], [46.8, 7.2]]) ctx.lineTo(X(x), Y(y))
      ctx.closePath()
      ctx.fill()
      rect(50.4, 11, 51, 13.2, '#8b9294')
      rect(48.6, 10.9, 55, 11.2, '#6f7678')
    }

    const say = (text, x, y, high, wide) => {
      ctx.save()
      ctx.translate(X(x), Y(y))
      // Read from port her bow is to the left, so there it is painted backwards.
      if (port) ctx.scale(-1, 1)
      ctx.fillStyle = '#17191b'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `700 ${high * 26}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`
      ctx.fillText(text, 0, 0, wide * k)
      ctx.restore()
    }
    ctx.letterSpacing = '7px'
    say('KYSTVAKT', 61.6, 2.9, 2.3, 13.2)
    ctx.letterSpacing = '2px'
    say('W342', 76.2, 2.9, 2.3, 6)
    ctx.letterSpacing = '0px'
    say('W342', 2.4, 2.2, 1.3, 3)
    ctx.restore()
  }
  // What has no picture on it.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, side * 2, w, h - side * 2)
}
