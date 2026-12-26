// node --test frontend/scripts/room/shapes.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Euler, Matrix4, Vector3 } from 'three'
import { PAGE_WIDTH } from '../../src/features/photography/album3d/lib/dimensions.js'
import { parquet } from '../../src/features/photography/album3d/lib/parquet.js'
import { timber } from '../../src/features/photography/album3d/lib/timber.js'
import { REST, cradle, glassGeometry, inside, sea } from '../../src/features/room/lib/bottle.js'
import { behind, cardGeometry, leanOf } from '../../src/features/room/lib/cardIndex.js'
import { CONTACTS, cardOf } from '../../src/features/room/lib/contacts.js'
import { DESK, deskLayout } from '../../src/features/room/lib/desk.js'
import { BLOCK, KEYS } from '../../src/features/room/lib/keys.js'
import { desk, keyboard, monitor, stand } from '../../src/features/room/lib/machine.js'
import { medalBody, medalFace, medalPlate, ribbon } from '../../src/features/room/lib/medal.js'
import { SEA, riding, swell } from '../../src/features/room/lib/ocean.js'
import { BESIDE, SLIDE_ROOM } from '../../src/features/photography/album3d/lib/room.js'
import { SHEET } from '../../src/features/room/lib/paper.js'
import { pentax } from '../../src/features/room/lib/pentax.js'
import { LENGTH, ship } from '../../src/features/room/lib/ship.js'

const box = (g) => { g.computeBoundingBox(); return g.boundingBox }

/** Every triangle has a size, a number for every corner, and light on its outside. */
function sound(g, name, least = 1e-10) {
  const flat = g.index ? g.toNonIndexed() : g
  const p = flat.attributes.position.array
  const n = flat.attributes.normal.array
  let wrong = 0
  for (let i = 0; i < p.length; i += 9) {
    const u = [0, 1, 2].map((k) => p[i + 3 + k] - p[i + k])
    const v = [0, 1, 2].map((k) => p[i + 6 + k] - p[i + k])
    const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const l = Math.hypot(...c)
    if (l < least) continue
    if (!(c[0] * n[i] + c[1] * n[i + 1] + c[2] * n[i + 2] > 0)) wrong++
  }
  assert.equal(wrong, 0, `${name}: ${wrong} triangles lit from inside`)
  for (const [key, { array }] of Object.entries(flat.attributes)) assert.ok(array.every(Number.isFinite), `${name} ${key}`)
}

test('everything on the desk is lit from the outside', () => {
  const { wood, brass } = desk()
  for (const [name, g] of Object.entries({ monitor: monitor(), stand: stand(), keyboard: keyboard(), wood, brass, medal: medalBody(), plate: medalPlate() })) sound(g, name)
})

test('she stays inside the bottle however the sea throws her about', () => {
  const scale = 0.86 / LENGTH
  const p = ship().attributes.position
  sound(ship(), 'ship')
  // Level, and at the furthest she can be moved in every way at once.
  const poses = [[0, 0, 0]]
  for (const h of [-0.012, 0.012]) for (const a of [-0.06, 0.06]) for (const b of [-0.16, 0.16]) poses.push([h, a, b])
  for (const [heave, pitch, roll] of poses) {
    const turn = new Matrix4().makeRotationFromEuler(new Euler(roll, 0, pitch))
    const v = new Vector3()
    for (let i = 0; i < p.count; i += 2) {
      v.set(p.getX(i) * scale - 0.43, p.getY(i) * scale, p.getZ(i) * scale).applyMatrix4(turn)
      const [x, y] = [v.x - 0.025, v.y + SEA + heave]
      // What is under water is hidden by it, and the bulb there may touch.
      if (y < SEA) continue
      assert.ok(Math.hypot(y, v.z) < inside(x) + 0.006, `at ${x.toFixed(2)}, ${y.toFixed(2)}, ${v.z.toFixed(2)} pitched ${pitch} rolled ${roll}`)
    }
  }
  assert.ok(box(glassGeometry()).max.y + REST < 0.7 && box(cradle()).min.y > -0.001)
})

test('the sea fills the bottle to the glass, keeps its level, and is a real sea', () => {
  const s = sea()
  // Where the water runs out in the neck there are folds a tenth of a millimetre across.
  sound(s, 'sea', 1e-5)
  const q = s.attributes.position
  for (let i = 0; i < q.count; i++) assert.ok(Math.hypot(q.getY(i), q.getZ(i)) < 0.298)
  let [low, high, sum, count] = [1, -1, 0, 0]
  for (let t = 0; t < 12; t += 0.37) {
    for (let x = -0.5; x < 0.6; x += 0.05) for (let z = -0.25; z <= 0.25; z += 0.05) {
      const h = swell(x, z, t)
      low = Math.min(low, h); high = Math.max(high, h); sum += h; count++
    }
    for (const [k, most] of Object.entries({ heave: 0.012, pitch: 0.06, roll: 0.16 })) assert.ok(Math.abs(riding(t, [0, 0])[k]) <= most)
  }
  assert.ok(high < 0.03 && low > -0.02 && high - low > 0.015, `${low.toFixed(4)} to ${high.toFixed(4)}`)
  assert.ok(Math.abs(sum / count) < 0.003, `level off by ${sum / count}`)
})

test('the albums can part without reaching what stands beside them', () => {
  // The rows' last album, moved over; and the last one of all, turned to show its cover.
  const reach = Math.max(0.52, 0.05 + Math.sin(0.3) * PAGE_WIDTH + 0.06)
  const { min } = box(cradle()).union(box(glassGeometry()))
  assert.ok(BESIDE.bottle + min.x > reach + 0.1, `${(BESIDE.bottle + min.x).toFixed(2)} against ${reach.toFixed(2)}`)
  assert.ok(BESIDE.camera + 0.42 < SLIDE_ROOM)
})

test('she floats level, bow forward, longer than she is tall', () => {
  const { min, max } = box(ship())
  assert.ok(max.x > 92 && max.x < 95 && max.y > 28 && max.y < 34 && Math.abs(max.z + min.z) < 1.5)
})

test('nothing on the desk stands on anything else, or over the edge', () => {
  const l = deskLayout(0.9)
  const turned = (w, d, yaw) => [Math.abs(w * Math.cos(yaw)) + Math.abs(d * Math.sin(yaw)), Math.abs(d * Math.cos(yaw)) + Math.abs(w * Math.sin(yaw))]
  const at = (name, position, w, d, yaw = 0, dz = 0) => {
    const [tw, td] = turned(w, d, yaw)
    return { name, x0: position[0] - tw / 2, x1: position[0] + tw / 2, z0: position[2] + dz - td / 2, z1: position[2] + dz + td / 2 }
  }
  const things = [
    at('folder', l.folder.position, 1.32, 1.68, l.folder.yaw), at('thesis', l.thesis.position, SHEET.w, SHEET.h, l.thesis.yaw),
    at('keyboard', l.keyboard.position, 2.5, 1, l.keyboard.yaw), at('cards', l.cards.position, 1.1, 0.8, l.cards.yaw),
    at('lamp', l.lamp, 0.95, 0.95), at('monitor foot', l.screen.position, 1.44, 1.32, l.screen.yaw, -0.74),
  ]
  for (const a of things) {
    assert.ok(a.x0 > l.left && a.x1 < l.right && a.z0 > l.back && a.z1 < l.front, `${a.name} is on the desk`)
    for (const b of things) {
      if (a === b) continue
      assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0, `${a.name} and ${b.name}`)
    }
  }
  assert.ok(DESK.w < 10)
})

test('there is a full set of keys, none on top of another', () => {
  assert.ok(KEYS.length > 95 && KEYS.length < 108, String(KEYS.length))
  for (const a of KEYS) {
    assert.ok(a.x >= 0 && a.x + a.w <= BLOCK.w + 1e-6 && a.y + a.h <= BLOCK.h + 1e-6, a.label)
    for (const b of KEYS) {
      if (a === b) continue
      assert.ok(a.x + a.w <= b.x + 1e-6 || b.x + b.w <= a.x + 1e-6 || a.y + a.h <= b.y + 1e-6 || b.y + b.h <= a.y + 1e-6, `${a.label} and ${b.label}`)
    }
  }
})

test('a card falls forward all the way, and comes round again from behind', () => {
  const n = CONTACTS.length
  let last = Infinity
  for (let k = -1.5; k < n - 1.5; k += 0.05) {
    const lean = leanOf(k, n)
    assert.ok(lean <= last, `at ${k.toFixed(2)}`)
    last = lean
  }
  // Wherever the wheel stands, one card is being read and each has its own place.
  for (let at = -7; at <= 12; at++) {
    const places = CONTACTS.map((_, i) => Math.round(behind(i, at, n))).sort((a, b) => a - b)
    assert.deepEqual(places, CONTACTS.map((_, i) => i - 1), `at ${at}`)
    assert.equal(behind(cardOf(at), at, n), 0)
  }
  assert.equal(cardGeometry(0).attributes.position.count, 24)
  assert.ok(medalFace().attributes.uv.array.every((v) => v > -0.01 && v < 1.01))
  assert.ok(box(ribbon()).max.y > 0.8)
})

test('the camera is the size of a real one, and stands on its foot', () => {
  const made = pentax()
  const parts = Object.values(made)
  for (const [name, g] of Object.entries(made)) {
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    sound(g, name)
  }
  const all = parts.map(box).reduce((a, b) => a.union(b))
  assert.ok(Math.abs(all.min.y) < 0.01)
  assert.ok(all.max.y > 88 && all.max.y < 97, `${all.max.y} mm tall`)
  assert.ok(all.max.x - all.min.x < 162)
})

test('the floor has no bare spots, and wraps', () => {
  const w = 128
  const { colour } = parquet(w)
  for (let i = 3; i < colour.length; i += 4) assert.equal(colour[i], 255)
  const step = (x0, x1) => {
    let d = 0
    for (let y = 0; y < w; y++) d += Math.abs(colour[(y * w + x0) * 4] - colour[(y * w + x1) * 4])
    return d / w
  }
  const inner = Array.from({ length: w - 1 }, (_, i) => step(i, i + 1))
  assert.ok(step(w - 1, 0) <= Math.max(...inner) * 1.1)
})

test('the wood wraps, and is the same wood every time', () => {
  const a = timber(256, 128)
  assert.deepEqual(a.colour.slice(0, 4000), timber(256, 128).colour.slice(0, 4000))
  // Across the join no more changes than between any two neighbours.
  const step = (x0, x1) => {
    let d = 0
    for (let y = 0; y < 128; y++) d += Math.abs(a.colour[(y * 256 + x0) * 4] - a.colour[(y * 256 + x1) * 4])
    return d / 128
  }
  const inner = Array.from({ length: 200 }, (_, i) => step(i + 20, i + 21))
  assert.ok(step(255, 0) <= Math.max(...inner) * 1.1)
})
