// The rules of Asteroid Run: no DOM, no React, so node can play it.
// The field is in art pixels. Ahead is measured as distance flown, and an
// asteroid stands still in that space; it is the rocket that moves through it.

export const W = 160
export const H = 190
/** The screen row that `dist` is measured at, and where the rocket starts. */
export const HOME = 160
export const BAND = { top: 104, bottom: 172 }
export const STEP = 1 / 120
/** A frame that took longer than this is played as this long: no jumping through rocks. */
export const LONGEST = 0.05
export const STEER = 92
const CLIMB = 60
const EDGE = 6
/** The rocket, as two circles: the nose and the body. */
export const HULL = [{ y: -4, r: 2.5 }, { y: 2, r: 4 }]
export const RADII = [3, 4, 5, 7, 10]
/** Sideways per forward of the open lane, gentle enough to be followed at full speed. */
const SLOPE = 0.6
const INSET = 20
/** How much distance it takes to reach full difficulty. */
export const FULL = 5000

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export const levelAt = (dist) => clamp(dist / FULL, 0, 1)
export const speedAt = (dist) => lerp(44, 118, levelAt(dist))
export const laneAt = (dist) => lerp(18, 10, levelAt(dist))
export const scoreOf = (game) => Math.floor(game.dist / 10)
export const screenY = (game, rock) => HOME - (rock.d - game.dist)

function random(game) {
  game.seed = (game.seed + 0x6d2b79f5) | 0
  let t = Math.imul(game.seed ^ (game.seed >>> 15), 1 | game.seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Where the open lane is, at a distance. */
export function laneX(game, d) {
  const { lane } = game
  let i = lane.length - 1
  while (i > 0 && lane[i - 1].d > d) i--
  const [a, b] = [lane[i - 1] ?? lane[i], lane[i]]
  if (d <= a.d) return a.x
  return lerp(a.x, b.x, Math.min(1, (d - a.d) / (b.d - a.d)))
}

function extendLane(game, to) {
  let last = game.lane.at(-1)
  while (last.d < to) {
    const length = 28 + random(game) * 36
    let dx = (random(game) * 2 - 1) * SLOPE * length
    if (last.x + dx < INSET || last.x + dx > W - INSET) dx = -dx
    last = { d: last.d + length, x: clamp(last.x + dx, INSET, W - INSET) }
    game.lane.push(last)
  }
}

/** Whether a rock there would leave the lane open, the whole time the rocket is level with it. */
function clearOfLane(game, x, d, r) {
  const need = laneAt(d) + r
  for (let at = d - r - 10; at <= d + r + 10; at++) {
    if (Math.abs(x - laneX(game, at)) < need) return false
  }
  return true
}

function addRow(game) {
  const at = game.next
  const level = levelAt(at)
  extendLane(game, at + 40)
  const count = 1 + (random(game) < 0.35 + level * 0.65 ? 1 : 0) + (random(game) < 0.15 + level * 0.45 ? 1 : 0)
  for (let n = 0; n < count; n++) {
    // A few tries, since much of the row may be lane.
    for (let tries = 0; tries < 6; tries++) {
      const r = RADII[Math.floor(random(game) ** 1.4 * RADII.length)]
      const x = Math.round(random(game) * W)
      const d = Math.round(at + random(game) * 12 - 6)
      if (!clearOfLane(game, x, d, r)) continue
      if (game.rocks.some((o) => Math.hypot(o.x - x, o.d - d) < o.r + r + 2)) continue
      game.rocks.push({ x, d, r, look: Math.floor(random(game) * 4) })
      break
    }
  }
  game.next += lerp(30, 17, level) * (0.8 + random(game) * 0.4)
}

function fill(game) {
  while (game.next < game.dist + HOME + 40) addRow(game)
  game.rocks = game.rocks.filter((o) => screenY(game, o) - o.r < H + 4)
  while (game.lane.length > 2 && game.lane[1].d < game.dist - 60) game.lane.shift()
}

export function newGame(seed = 1) {
  const game = {
    seed, x: W / 2, y: HOME, tilt: 0, dist: 0, time: 0, owed: 0, crashed: false,
    rocks: [], next: 190, lane: [{ d: -60, x: W / 2 }, { d: 160, x: W / 2 }],
  }
  fill(game)
  return game
}

export const collides = (game, rocks = game.rocks) => rocks.some((o) => {
  const y = screenY(game, o)
  // A shade smaller than it is drawn, so a graze is a miss.
  return HULL.some((c) => Math.hypot(o.x - game.x, y - (game.y + c.y)) < o.r - 0.5 + c.r)
})

function step(game, input) {
  game.tilt = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  const rise = (input.down ? 1 : 0) - (input.up ? 1 : 0)
  game.x = clamp(game.x + game.tilt * STEER * STEP, EDGE, W - EDGE)
  game.y = clamp(game.y + rise * CLIMB * STEP, BAND.top, BAND.bottom)
  game.dist += speedAt(game.dist) * STEP
  game.time += STEP
  fill(game)
  if (collides(game)) game.crashed = true
}

/** Plays `seconds` of it in equal small steps, so it is the same game at any frame rate. */
export function advance(game, input, seconds) {
  game.owed += Math.min(seconds, LONGEST)
  while (game.owed >= STEP - 1e-9 && !game.crashed) {
    game.owed -= STEP
    step(game, input)
  }
  return game
}
