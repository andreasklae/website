// The game without a screen: no DOM, no React, so node can play it.
// Positions are in the pixels of the 320 x 240 picture.

export const W = 320
export const H = 240
export const HORIZON = 92
export const ROUND = 60
export const TICK = 1 / 120
/** The longest frame that counts, so a stalled tab does not skip the round. */
export const MAX_STEP = 0.05
export const FLIGHT = 0.11
export const AIM = { minX: 4, maxX: W - 4, minY: 40, maxY: 196 }
export const PIVOT = { x: 160, y: 236 }

// Layers of sea from the horizon to under the rail, each livelier than the one behind.
export const LAYERS = [0, 4, 10, 18, 28, 40, 54, 69, 85, 102].map((d, i) => ({
  y: HORIZON + d,
  amp: 0.3 + i * 0.32,
  freq: 0.16 - i * 0.011,
  speed: 0.7 + i * 0.16,
  phase: i * 2.4,
}))

export const waveY = (l, x, t) => {
  const s = LAYERS[l]
  return s.y + s.amp * (Math.sin(x * s.freq + t * s.speed + s.phase) + 0.4 * Math.sin(x * s.freq * 2.7 - t * s.speed * 1.3))
}

export const SIZES = ['s', 'm', 'l']
const BANDS = { s: { layers: [2, 3], speed: 6, worth: 3 }, m: { layers: [4, 5], speed: 9, worth: 2 }, l: { layers: [6, 7], speed: 13, worth: 1 } }

/** Width and height of the part that can be hit, as the sprites are drawn. */
export const BOX = {
  duck: { s: [11, 9], m: [17, 13], l: [25, 19] },
  gold: { s: [11, 9], m: [17, 13], l: [25, 19] },
  target: { s: [9, 11], m: [13, 16], l: [19, 23] },
  puffin: { s: [9, 10], m: [13, 14], l: [19, 20] },
  seal: { s: [19, 9], m: [27, 13], l: [39, 18] },
}
export const FRIENDS = ['puffin', 'seal']
const BASE = { duck: 10, target: 15, gold: 50 }
export const PENALTY = 50
const GONE_AFTER = 1.1
const SULK = 2

export const pointsFor = (kind, size) => (FRIENDS.includes(kind) ? -PENALTY : BASE[kind] * BANDS[size].worth)

// A seeded generator kept in the game itself, so a round can be replayed.
const random = (g) => {
  g.seed = (g.seed + 0x6d2b79f5) | 0
  let t = Math.imul(g.seed ^ (g.seed >>> 15), 1 | g.seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (g, list) => list[Math.floor(random(g) * list.length)]

/** Where a floater sits now, and how much of it the water in front leaves showing. */
export function place(f, t) {
  const here = LAYERS[f.layer]
  const next = LAYERS[f.layer + 1]
  const y = Math.round(here.y + (next.y - here.y) * 0.75 + here.amp * 0.9 * Math.sin(t * 2.1 + f.id * 1.7))
  const [w, h] = BOX[f.kind][f.size]
  const x = Math.round(f.x)
  return { x, y, w, h, left: x - Math.floor(w / 2), top: y - h, bottom: Math.min(y, waveY(f.layer + 1, x, t)) }
}

export function addFloater(g, kind, size, x, dir, layer = BANDS[size].layers[0]) {
  const speed = BANDS[size].speed * (kind === 'gold' ? 2.6 : kind === 'seal' ? 0.5 : 0.8 + random(g) * 0.5)
  const f = { id: g.nextId++, kind, size, layer, x, vx: dir * speed, hitAt: null, sulkAt: null }
  g.floaters.push(f)
  return f
}

const COUNT = { duck: 6, target: 3, puffin: 1, seal: 1 }

/** Brings in one of a kind, clear of whatever is already on that stretch of water. */
function spawn(g, kind, anywhere) {
  for (let tries = 0; tries < 8; tries++) {
    const size = kind === 'gold' ? pick(g, ['s', 'm']) : pick(g, SIZES)
    const layer = pick(g, BANDS[size].layers)
    const dir = random(g) < 0.5 ? 1 : -1
    const x = anywhere ? 20 + random(g) * (W - 40) : dir > 0 ? -20 : W + 20
    const crowded = g.floaters.some((f) => Math.abs(f.layer - layer) <= 1 && Math.abs(f.x - x) < 40)
    if (!crowded) return addFloater(g, kind, size, x, dir, layer)
  }
  return null
}

export function createGame(seed = 1, { empty = false } = {}) {
  const g = {
    seed, nextId: 1, t: 0, acc: 0, left: ROUND, over: false, score: 0,
    aim: { x: W / 2, y: 140 }, heat: 0, jammed: false, cooldown: 0, burst: 0, shots: 0,
    floaters: [], bullets: [], effects: [], empty, spawnIn: 0, goldAt: 0,
  }
  g.goldAt = 12 + random(g) * 36
  if (!empty) {
    for (const [kind, n] of Object.entries(COUNT)) for (let i = 0; i < n; i++) spawn(g, kind, true)
  }
  return g
}

export const setAim = (g, x, y) => {
  g.aim.x = Math.min(AIM.maxX, Math.max(AIM.minX, x))
  g.aim.y = Math.min(AIM.maxY, Math.max(AIM.minY, y))
}

/** The floater a shot landing here strikes: the nearest one showing at that spot. */
export function struck(g, x, y) {
  let best = null
  for (const f of g.floaters) {
    if (f.hitAt !== null) continue
    const p = place(f, g.t)
    if (x < p.left - 1 || x > p.left + p.w + 1 || y < p.top - 1 || y > p.bottom) continue
    if (!best || f.layer > best.layer) best = f
  }
  return best
}

const effect = (g, kind, x, y, more) => g.effects.push({ kind, x, y, at: g.t, seed: g.shots + g.nextId, ...more })

function land(g, b) {
  const f = struck(g, b.x, b.y)
  if (!f) {
    if (b.y > HORIZON) effect(g, 'splash', b.x, b.y)
    return
  }
  const p = place(f, g.t)
  if (FRIENDS.includes(f.kind)) {
    // Never hurt, only offended; a whole burst costs the same as one round.
    if (f.sulkAt !== null && g.t - f.sulkAt < SULK) return
    f.sulkAt = g.t
    g.score = Math.max(0, g.score - PENALTY)
    effect(g, 'friend', p.x, p.top, { points: -PENALTY })
    return
  }
  const points = pointsFor(f.kind, f.size)
  f.hitAt = g.t
  g.score += points
  effect(g, f.kind === 'target' ? 'shatter' : 'quack', p.x, p.y - p.h / 2, { points, size: f.size, gold: f.kind === 'gold' })
}

const RATE = 0.075
const PAUSE = 0.17
const PER_BURST = 4
const HEAT_PER_SHOT = 0.045
const COOL = { firing: 0.08, idle: 0.55, jammed: 0.4 }
const RECOVERED = 0.3

function shoot(g) {
  g.shots++
  g.bullets.push({ x: g.aim.x + (random(g) - 0.5) * 4, y: g.aim.y + (random(g) - 0.5) * 3, at: g.t })
  g.burst = (g.burst + 1) % PER_BURST
  g.cooldown += g.burst ? RATE : PAUSE
  g.heat = Math.min(1, g.heat + HEAT_PER_SHOT)
  if (g.heat >= 1) g.jammed = true
}

function tick(g, input) {
  const dt = TICK
  g.t += dt
  g.left = Math.max(0, g.left - dt)
  if (input.dx || input.dy) setAim(g, g.aim.x + (input.dx || 0) * 150 * dt, g.aim.y + (input.dy || 0) * 110 * dt)

  const firing = input.fire && !g.jammed
  g.cooldown = Math.max(0, g.cooldown - dt)
  if (firing && g.cooldown <= 1e-9) shoot(g)
  if (!input.fire) g.burst = 0
  g.heat = Math.max(0, g.heat - dt * (g.jammed ? COOL.jammed : input.fire ? COOL.firing : COOL.idle))
  if (g.jammed && g.heat <= RECOVERED) g.jammed = false

  for (const f of g.floaters) if (f.hitAt === null) f.x += f.vx * dt
  g.bullets = g.bullets.filter((b) => {
    if (g.t - b.at < FLIGHT) return true
    land(g, b)
    return false
  })
  g.floaters = g.floaters.filter((f) => (f.hitAt !== null ? g.t - f.hitAt < GONE_AFTER : f.x > -30 && f.x < W + 30))
  g.effects = g.effects.filter((e) => g.t - e.at < 1.2)

  if (!g.empty) {
    g.spawnIn -= dt
    if (g.spawnIn <= 0) {
      const short = Object.entries(COUNT).find(([kind, n]) => g.floaters.filter((f) => f.kind === kind && f.hitAt === null).length < n)
      if (short) spawn(g, short[0], false)
      g.spawnIn = 0.55
    }
    if (g.goldAt !== null && ROUND - g.left >= g.goldAt && spawn(g, 'gold', false)) g.goldAt = null
  }
  if (g.left <= 1e-9) {
    g.left = 0
    g.over = true
    g.bullets = []
  }
}

/** Moves the round on by `dt` seconds, in equal ticks so every screen plays the same game. */
export function step(g, dt, input = {}) {
  g.acc += Math.min(MAX_STEP, Math.max(0, dt))
  while (g.acc >= TICK - 1e-9 && !g.over) {
    g.acc -= TICK
    tick(g, input)
  }
  return g
}
