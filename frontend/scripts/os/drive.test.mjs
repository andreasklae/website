// node --test frontend/scripts/os/drive.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { eachDot } from '../../src/features/os/programs/drive/font.js'
import { layRoute, PLACES, ROAD, SHARPEST, STEP } from '../../src/features/os/programs/drive/route.js'
import { CAR, distance, FASTEST, MOOSE, moving, nightAt, NO_KEYS, pass, startGame, step, TICK, VEHICLE, wayPast } from '../../src/features/os/programs/drive/rules.js'

const LEGS = 14
const long = () => { const r = layRoute(); while (r.gates.length <= LEGS + 1) r.reach(r.segs.length); return r }

/** Somebody who looks a little ahead, steers for the widest gap, and lets go of the throttle when it gets tight.
 * They keep to about 200 km/h unless told otherwise. */
function driver(g, fast = 55) {
  const soon = (m) => m.x + m.way * 2.3 * Math.max(0, (m.z - g.z) / Math.max(8, g.v))
  const spans = [
    ...g.cars.filter((c) => c.z - g.z > -6 && c.z - g.z < Math.max(20, (g.v - c.v * c.way) * 2.2)).map((c) => [c.x - VEHICLE, c.x + VEHICLE]),
    ...g.moose.filter((m) => !m.met && Math.abs(m.x) < 11 && m.z > g.z - 4 && m.z < g.z + 110).map((m) => [soon(m) - MOOSE - 0.7, soon(m) + MOOSE + 0.7]),
  ]
  const want = spans.length ? wayPast(spans)?.x ?? 0 : 2.9
  const curve = g.route.segs[Math.floor(g.z / STEP) + 3].curve
  const turn = (want - g.x) * 0.9 - g.vx * 0.18 + curve * g.v * g.v * 0.06
  return { up: g.v < 30 || (g.v < fast && Math.abs(turn) < 1.35), down: false, left: turn < -0.18, right: turn > 0.18 }
}

test('the road joins up, in height, direction and bend', () => {
  const { segs } = long()
  segs.slice(2).forEach((s, i) => {
    const [a, b] = [segs[i], segs[i + 1]]
    assert.ok(Math.abs(s.y - b.y) / STEP < 0.13, `too steep at ${s.i}`)
    assert.ok(Math.abs(s.y - 2 * b.y + a.y) < 0.08, `a kink at ${s.i}`)
    assert.ok(Math.abs(s.curve - b.curve) < 0.0012, `the bend jumps at ${s.i}`)
    assert.ok(Math.abs(s.curve) <= SHARPEST + 1e-9)
    assert.ok(s.y > 2, `under water at ${s.i}`)
  })
})

test('a longer road begins like the shorter one', () => {
  const [a, b] = [layRoute(), long()]
  assert.deepEqual(a.segs.slice(0, 900).map((s) => [s.y, s.curve]), b.segs.slice(0, 900).map((s) => [s.y, s.curve]))
})

/** How many checkpoints they reach before the time is up, and the least they had left at one. */
function drivenBy(fast) {
  const g = startGame(long())
  let [least, off] = [99, 0]
  while (moving(g) && g.gate <= LEGS) {
    const [gate, clock] = [g.gate, g.clock]
    pass(g, driver(g, fast), 1 / 60)
    if (g.gate !== gate && gate) least = Math.min(least, clock)
    if (g.grass) off++
  }
  return { gates: g.gate - 1, least, grass: off / 60 / g.t }
}

test('the clock is strict: quick drivers get far, careful ones some way, slow ones nowhere', () => {
  const [quick, careful, slow] = [55, 50, 42].map(drivenBy)
  assert.ok(quick.gates >= LEGS && quick.least > 2, JSON.stringify(quick))
  assert.ok(careful.gates >= 5 && careful.gates <= LEGS, JSON.stringify(careful))
  assert.ok(slow.gates <= 2, JSON.stringify(slow))
  assert.ok(quick.grass < 0.03, 'and the road can be kept at that speed')
})

test('every bend can be held, if not always at full speed', () => {
  const route = long()
  route.traffic.length = 0
  route.moose.length = 0
  const g = startGame(route)
  let widest = 0
  while (g.gate <= LEGS) {
    step(g, driver(g, FASTEST))
    widest = Math.max(widest, Math.abs(g.x))
  }
  assert.ok(widest < ROAD + 1, `${widest.toFixed(1)} m out`)
})

test('the sharpest bends do need a lighter foot', () => {
  const g = startGame(long())
  g.mode = 'drive'; g.clock = 99
  g.route.traffic.length = 0
  g.z = g.route.segs.find((s) => Math.abs(s.curve) > 0.0055).i * STEP - 40
  g.x = 0; g.v = FASTEST
  const from = g.v
  let out = 0
  for (let i = 0; i < 4 / TICK; i++) { step(g, { ...NO_KEYS, up: true }); out = Math.max(out, Math.abs(g.x)) }
  assert.ok(out > ROAD, 'hands off the wheel, a bend carries you out')
  assert.ok(g.v < from)
})

test('there is always a way past', () => {
  const g = startGame(long())
  let seen = 0
  while (moving(g) && g.gate <= LEGS) {
    pass(g, driver(g), 1 / 60)
    const all = [...g.cars.map((c) => [c.z, c.x - VEHICLE, c.x + VEHICLE]), ...g.moose.map((m) => [m.z, m.x - MOOSE, m.x + MOOSE])]
    for (const [z] of all) {
      const abreast = all.filter((o) => Math.abs(o[0] - z) < 9)
      if (abreast.length > 1) seen++
      const way = wayPast(abreast.map(([, a, b]) => [a, b]))
      assert.ok(way && way.width > CAR * 2 + 0.4, `shut at ${Math.round(z)} m`)
    }
  }
  assert.ok(seen > 50, 'and this did look at some meeting each other')
})

test('a moose is not harmed, only annoyed, and walks on', () => {
  const g = startGame(long())
  g.mode = 'drive'; g.clock = 99
  const { at } = g.route.moose[0]
  g.z = at - 60; g.v = 40; g.nextCar = 1e9
  g.moose = [{ z: at, x: 0, way: 1, walked: 0, cross: -9, met: false }]
  g.nextMoose = 1; g.x = 2
  while (!g.moose[0].met) step(g, NO_KEYS)
  const { x } = g.moose[0]
  assert.equal(g.news.kind, 'moose')
  assert.ok(g.v < 10 && g.spinning > 0)
  for (let i = 0; i < 4 / TICK; i++) step(g, NO_KEYS)
  assert.ok(g.moose[0].x > x + 3)
})

test('it plays the same however often the screen is drawn', () => {
  const after = (hz) => {
    const g = startGame(long())
    for (let i = 0; i < 40 * hz; i++) {
      const t = i / hz
      pass(g, { ...NO_KEYS, up: t >= 3, left: t % 4 >= 3.5, right: t % 4 >= 1 && t % 4 < 1.5 }, 1 / hz)
    }
    return [g.mode, g.z, g.x, g.v, g.clock]
  }
  const sixty = after(60)
  assert.ok(sixty[1] > 1000)
  assert.deepEqual(after(120), sixty)
  assert.deepEqual(after(30), sixty)
})

test('when time is up the car rolls to a stop and everything rests', () => {
  const g = startGame(long())
  for (let i = 0; i < 120 && g.mode !== 'over'; i++) for (let k = 0; k < 60; k++) pass(g, NO_KEYS, 1 / 60)
  assert.equal(g.mode, 'over')
  assert.equal(moving(g), false)
  const was = g.t
  pass(g, NO_KEYS, 0.1)
  assert.equal(g.t, was)
})

test('it goes from sunset to night, without a jump', () => {
  const g = startGame(long())
  let last = nightAt(g)
  assert.equal(last, 0)
  for (let leg = 1; leg < LEGS; leg++) {
    g.gate = leg
    const [a, b] = [g.route.gates[leg - 1], g.route.gates[leg]]
    for (g.z = a.at; g.z < b.at; g.z += 50) {
      const now = nightAt(g)
      assert.ok(Math.abs(now - last) < 0.03 && now >= 0 && now <= 1)
      last = now
    }
    if (leg === 5) assert.equal(last, 1)
  }
})

test('every place on the way can be written', () => {
  for (const c of new Set(PLACES.join(''))) {
    let dots = 0
    eachDot(c, 1, () => { dots++ })
    assert.ok(dots > 3, c)
  }
})
