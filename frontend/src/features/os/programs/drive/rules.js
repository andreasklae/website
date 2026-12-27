import { LANE, layRoute, RAIL, ROAD, roadAt, STEP } from './route.js'

/** One step of the game, in seconds. The screen shows however many of them have gone by. */
export const TICK = 1 / 120
/** More than this is not caught up with: the tab was asleep. */
const LONGEST = 0.1

/** Metres a second: about 210 km/h, and what the grass allows. */
export const FASTEST = 58
const ON_GRASS = 20
/** How quickly the wheels can take the car sideways, and how hard a bend pulls the other way. */
const SIDEWAYS = 9.8
const PULL = 0.58
/** Half widths, in metres. */
export const CAR = 1.05
export const VEHICLE = 1.25
export const MOOSE = 1.3
/** How far ahead things begin to move. Just past where they can be seen. */
const AWAKE = 372
const COUNTDOWN = 2.4

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const toward = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by))

export const NO_KEYS = { up: false, down: false, left: false, right: false }

export function newGame(route = layRoute()) {
  const start = route.gates[0].at - 44
  return {
    route,
    /** title, count, drive, coast (out of time, still rolling), over */
    mode: 'title',
    t: 0,
    left: 0,
    start,
    z: start,
    x: LANE,
    v: 0,
    vx: 0,
    steer: 0,
    /** Which way the road has turned since the start, for what is far away. */
    heading: 0,
    clock: 0,
    count: COUNTDOWN,
    gate: 0,
    cars: [],
    moose: [],
    nextCar: 0,
    nextMoose: 0,
    spin: 0,
    spinning: 0,
    skid: 0,
    grass: false,
    braking: false,
    bump: 0,
    news: null,
  }
}

/** A few seconds more than the first stretch is worth, for getting up to speed. */
const firstClock = (route) => route.gates[0].seconds + 5

export const startGame = (route) => { const g = newGame(route); return { ...g, mode: 'count', clock: firstClock(g.route) } }
export const distance = (g) => Math.max(0, g.z - g.start)
/** Whether anything moves by itself, and so whether frames are needed. */
export const moving = (g) => g.mode === 'count' || g.mode === 'drive' || g.mode === 'coast'

/** Where a way past is wide enough for the car: the middle of the widest gap between those abreast, or null. */
export function wayPast(spans, lo = -ROAD - 1, hi = ROAD + 1) {
  let best = null
  let from = lo
  for (const [a, b] of [...spans].sort((p, q) => p[0] - q[0]).concat([[hi, hi]])) {
    if (a - from >= CAR * 2 && (!best || a - from > best.width)) best = { x: (a + from) / 2, width: a - from }
    from = Math.max(from, b)
  }
  return best
}

const say = (g, kind, more) => { g.news = { kind, t: g.t, ...more } }

/** Knocked about, never broken. */
function knock(g, { keep, dir, spin }) {
  g.v *= keep
  g.vx = dir * 5
  g.bump = 0.35
  if (spin) { g.spinning = spin; g.spin = dir }
}

function wake(g) {
  const { traffic, moose } = g.route
  while (traffic[g.nextCar]?.at < g.z + AWAKE) {
    const c = traffic[g.nextCar++]
    g.cars.push({ kind: c.kind, way: c.way, z: c.at, x: c.way * LANE, v: c.speed, speed: c.speed, honk: -9 })
  }
  while (moose[g.nextMoose]?.at < g.z + 178) {
    const m = moose[g.nextMoose++]
    g.moose.push({ z: m.at, x: m.from * 8.5, way: -m.from, walked: 0, cross: -9, met: false })
  }
}

const inTheRoad = (m) => Math.abs(m.x) < ROAD + 2

function others(g, dt) {
  for (const c of g.cars) {
    let want = c.speed
    for (const o of g.cars) {
      const ahead = (o.z - c.z) * c.way
      if (o !== c && o.way === c.way && ahead > 0 && ahead < 14) want = Math.min(want, o.v * (ahead < 9 ? 0.7 : 1))
    }
    // Everyone waits for a moose. It is not in a hurry.
    for (const m of g.moose) {
      const ahead = (m.z - c.z) * c.way
      if (ahead > 0 && ahead < 42 && inTheRoad(m)) want = Math.min(want, Math.max(0, (ahead - 14) * 0.8))
    }
    c.v = toward(c.v, want, 16 * dt)
    c.z += c.v * c.way * dt
  }
  for (const m of g.moose) {
    if (g.t - m.cross < 1.6 || Math.abs(m.x) > 13) continue
    // It looks before it steps out: nobody who is too close to stop is made to.
    const edge = m.x * m.way < -ROAD - 1.5
    if (edge && g.cars.some((c) => { const ahead = (m.z - c.z) * c.way; return ahead > -12 && ahead < 36 })) continue
    m.x += m.way * 2.3 * dt
    m.walked += 2.3 * dt
  }
  g.cars = g.cars.filter((c) => c.z > g.z - 60)
  g.moose = g.moose.filter((m) => m.z > g.z - 60)
}

function meet(g) {
  for (const c of g.cars) {
    if (Math.abs(c.z - g.z) > 4.2 || Math.abs(c.x - g.x) > CAR + VEHICLE - 0.2) continue
    const dir = Math.sign(g.x - c.x) || -c.way
    c.honk = g.t
    if (c.way > 0 && c.z > g.z) {
      // Into the back of it: it keeps rolling and you do not.
      g.v = Math.min(g.v, c.v * 0.6)
      g.z = c.z - 4.3
      knock(g, { keep: 1, dir })
    } else {
      knock(g, { keep: 0.3, dir, spin: 0.9 })
      // Out from between the wheels, or it would happen again next step.
      g.x = c.x + dir * (CAR + VEHICLE)
    }
  }
  for (const m of g.moose) {
    if (m.met || Math.abs(m.z - g.z) > 3 || Math.abs(m.x - g.x) > CAR + MOOSE - 0.3) continue
    // The car goes round it, on its own axis. The moose only thinks less of you.
    m.met = true
    m.cross = g.t
    say(g, 'moose')
    knock(g, { keep: 0.16, dir: Math.sign(g.x - m.x) || -m.way, spin: 1.1 })
  }
}

function sides(g, seg) {
  const wall = (at) => {
    if (Math.abs(g.vx) > 1.5 || g.v > 20) { g.bump = Math.max(g.bump, 0.15); g.v *= g.v > 26 ? 0.82 : 0.97 }
    g.x = Math.sign(at) * (Math.abs(at) - 0.12)
    g.vx = -Math.sign(at) * 2.6
  }
  const rail = RAIL - CAR + 0.1
  if (g.x < 0 && (seg.rail || seg.tunnel) && g.x < -rail) wall(-rail)
  if (g.x > 0 && (seg.railRight || seg.tunnel) && g.x > rail) wall(rail)
  g.x = clamp(g.x, -10.5, 10.5)
  if (g.spinning > 0) return
  for (const s of [seg, g.route.segs[seg.i + 1]]) {
    for (const o of s.things) {
      if (!o.solid || o.hit === g || Math.abs(o.x - g.x) > o.solid + CAR - 0.25) continue
      if (Math.abs(s.i * STEP + 2 - g.z) > 3) continue
      o.hit = g
      knock(g, { keep: 0.25, dir: -Math.sign(o.x), spin: g.v > 18 ? 0.8 : 0 })
    }
  }
}

function drive(g, keys, dt) {
  const { seg, curve } = roadAt(g.route, g.z)
  const gone = g.spinning > 0
  const go = g.mode === 'drive' && !gone
  g.grass = Math.abs(g.x) > ROAD + 0.6
  g.braking = go && keys.down

  if (go && keys.up) g.v += 14.5 * Math.max(0, 1 - (g.v / FASTEST) ** 1.7) * dt
  else g.v -= (g.mode === 'coast' ? 11 : gone ? 9 : 4.5) * dt
  if (g.braking) g.v -= 30 * dt
  if (g.grass && g.v > ON_GRASS) g.v -= (g.v - ON_GRASS) * 1.5 * dt
  g.v = clamp(g.v, 0, FASTEST)

  // The wheels turn quickly but not at once, and come back faster than they go out.
  const want = gone ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
  g.steer = toward(g.steer, want, (want === 0 || want * g.steer < 0 ? 9 : 4.6) * dt)
  // A slow car turns less, and one at full speed a little less than at the best speed for it.
  const bite = Math.min(1, g.v / 16) * (1 - 0.16 * (g.v / FASTEST) ** 2)
  const pull = curve * g.v * g.v * PULL
  const aim = g.steer * SIDEWAYS * bite - pull
  // Grip is how soon the car does as the wheels say.
  g.vx += (aim - g.vx) * (1 - Math.exp(-(gone ? 2 : g.grass ? 4 : 9) * dt))
  g.x += g.vx * dt
  const strain = Math.abs(g.steer) * Math.min(1, Math.abs(pull) / 6.5) + (g.braking && g.v > 25 ? 0.8 : 0)
  g.skid = toward(g.skid, gone || strain > 0.75 ? 1 : 0, 5 * dt)

  g.z += g.v * dt
  g.heading += curve * g.v * dt
  g.spinning = Math.max(0, g.spinning - dt)
  g.bump = Math.max(0, g.bump - dt)
  sides(g, seg)
}

function gates(g) {
  const next = g.route.gates[g.gate]
  if (g.z < next.at) return
  g.route.reach(next.i + 1200)
  const more = next.seconds
  // The first one only shows where it begins; its seconds were on the clock already.
  if (g.gate) {
    g.clock = Math.min(99, g.clock + more)
    say(g, 'gate', { seconds: more, name: next.name })
  }
  // Rolling over the line with the last of the speed counts.
  if (g.mode === 'coast') g.mode = 'drive'
  g.gate++
}

/** One tick. Changes the game it is given. */
export function step(g, keys, dt = TICK) {
  g.t += dt
  if (g.mode === 'count') {
    g.count -= dt
    if (g.count > 0) return
    g.mode = 'drive'
    say(g, 'go')
  }
  if (g.mode !== 'drive' && g.mode !== 'coast') return
  wake(g)
  others(g, dt)
  drive(g, keys, dt)
  meet(g)
  gates(g)
  if (g.mode === 'drive') {
    g.clock = Math.max(0, g.clock - dt)
    if (g.clock === 0) g.mode = 'coast'
  } else if (g.v < 0.2) {
    g.v = 0
    g.mode = 'over'
  }
}

/** Lets this much time go by, in whole ticks, and keeps the rest for next time. */
export function pass(g, keys, seconds) {
  g.left += Math.min(LONGEST, Math.max(0, seconds))
  // A hair of slack, or sixty and a hundred and twenty frames drift apart by rounding.
  while (g.left >= TICK - 1e-9 && moving(g)) {
    step(g, keys)
    g.left -= TICK
  }
}

/** 0 at sunset, 1 deep in the night. After a few legs of northern lights the morning comes, and then another evening. */
export function nightAt(g) {
  const n = g.gate - 1
  const [from, to] = [g.route.gates[Math.max(0, n)], g.route.gates[Math.max(1, g.gate)]]
  const legs = Math.max(0, n) + clamp((g.z - from.at) / (to.at - from.at), 0, 1)
  const at = legs % 11
  return at < 3.2 ? at / 3.2 : at < 7.8 ? 1 : (11 - at) / 3.2
}
