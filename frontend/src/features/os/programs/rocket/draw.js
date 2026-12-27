// Everything that is put on the 160 by 190 canvas.

import { H, W, RADII, scoreOf, screenY } from './game.js'
import { write } from './font.js'
import { TEXT } from './text.js'

const C = {
  sky: '#0d0b1f', haze: '#15112e', far: '#4a4670', mid: '#8d89b8', near: '#f4f1ff',
  edge: '#241a1c', dark: '#5b4239', rock: '#8c6a55', light: '#c09a78',
  white: '#f4f1ff', steel: '#a7a9c4', red: '#e0474c', blood: '#8f2f43', glass: '#57c7f2',
  yellow: '#ffe45c', orange: '#ff9b2f', green: '#63f08c', panel: 'rgba(13, 11, 31, .82)',
}

const dot = (ctx, x, y, color, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h) }

/** A repeatable 0..1 for a pair of numbers, so scenery needs nothing stored. */
const noise = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}

const STARS = [
  { count: 60, speed: 0.12, color: C.far },
  { count: 28, speed: 0.3, color: C.mid },
  { count: 10, speed: 0.6, color: C.near },
]

function sky(ctx, dist) {
  dot(ctx, 0, 0, C.sky, W, H)
  // A faint band across the sky, dithered so it stays within the palette.
  const drift = Math.floor(dist * 0.05)
  ctx.fillStyle = C.haze
  for (let y = 0; y < H; y++) {
    const mid = 80 + Math.sin((y - drift) / 33) * 38
    for (let x = (y % 2); x < W; x += 2) if (Math.abs(x - mid) < 26 - noise(x, (y - drift) % 400) * 14) ctx.fillRect(x, y, 1, 1)
  }
  STARS.forEach((layer, l) => {
    for (let i = 0; i < layer.count; i++) {
      const x = Math.floor(noise(i, l + 1) * W)
      const y = Math.floor(noise(l + 7, i) * H + dist * layer.speed) % H
      dot(ctx, x, y, layer.color)
      // A few of the near ones twinkle as crosses.
      if (l === 2 && i % 4 === 0) { dot(ctx, x - 1, y, C.far, 3, 1); dot(ctx, x, y - 1, C.far, 1, 3); dot(ctx, x, y, C.near) }
    }
  })
}

const cache = new Map()

/** A lumpy rock lit from the upper left, drawn once for each size and look. */
function sprite(r, look) {
  const key = `${r}-${look}`
  if (cache.has(key)) return cache.get(key)
  const size = r * 2 + 3
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const mid = r + 1
  const seed = r * 10 + look
  const inside = (x, y) => {
    const [dx, dy] = [x - mid, y - mid]
    const a = Math.atan2(dy, dx)
    const lump = 1 + Math.sin(a * 3 + seed) * 0.08 + Math.sin(a * 5 + seed * 2.3) * 0.07
    return Math.hypot(dx, dy) <= r * lump + 0.3
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inside(x, y)) continue
      const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)
      const lit = (mid - x + mid - y) / (r * 2) + (noise(x + seed, y) - 0.5) * 0.3
      dot(ctx, x, y, rim ? C.edge : lit > 0.3 ? C.light : lit < -0.25 ? C.dark : C.rock)
    }
  }
  const craters = r < 4 ? 0 : Math.floor(r / 3)
  for (let i = 0; i < craters; i++) {
    const a = noise(seed, i) * Math.PI * 2
    const far = r * (i ? 0.55 : 0.2)
    const [x, y] = [Math.round(mid + Math.cos(a) * far), Math.round(mid + Math.sin(a) * far)]
    const s = r > 6 && i === 0 ? 3 : 2
    dot(ctx, x, y, C.dark, s, s)
    dot(ctx, x, y - 1, C.edge, s, 1)
    dot(ctx, x, y + s, C.light, s, 1)
  }
  cache.set(key, canvas)
  return canvas
}

const rock = (ctx, x, y, r, look) => ctx.drawImage(sprite(r, look), Math.round(x) - r - 1, Math.round(y) - r - 1)

const ROCKET = [
  '.....k.....',
  '....krk....',
  '...krrrk...',
  '...krrdk...',
  '..kwwwwsk..',
  '..kwkkksk..',
  '..kwkbgsk..',
  '..kwkggsk..',
  '..kwkkksk..',
  '..kwwwwsk..',
  '.krkwwskdk.',
  'krrkwwskddk',
  'krrkrrdkddk',
  'krk.kkk.kdk',
  'kk..ksk..kk',
]
const INK = { k: C.edge, r: C.red, d: C.blood, w: C.white, s: C.steel, g: C.glass, b: C.white }
const FLAMES = [
  ['.ooo.', '.oyo.', '..y..', '..o..'],
  ['.oyo.', '.yyy.', '.oyo.', '..o..', '..r..'],
  ['.ooo.', '..y..', '..o..'],
]
const FIRE = { o: C.orange, y: C.yellow, r: C.red }

function stamp(ctx, art, inks, left, top) {
  art.forEach((row, y) => Array.from(row).forEach((c, x) => { if (inks[c]) dot(ctx, left + x, top + y, inks[c]) }))
}

function rocket(ctx, game, flame) {
  const [x, y] = [Math.round(game.x), Math.round(game.y)]
  stamp(ctx, ROCKET, INK, x - 5, y - 8)
  // It leans by showing the flame trailing to the other side.
  stamp(ctx, FLAMES[flame], FIRE, x - 2 - game.tilt, y + 7)
}

function panel(ctx, x, y, w, h) {
  dot(ctx, x, y, C.panel, w, h)
  dot(ctx, x, y, C.far, w, 1); dot(ctx, x, y + h - 1, C.far, w, 1)
  dot(ctx, x, y, C.far, 1, h); dot(ctx, x + w - 1, y, C.far, 1, h)
}

function hud(ctx, game, best, t) {
  write(ctx, String(scoreOf(game)), 4, 4, { align: 'left' })
  write(ctx, `${t.best} ${best}`, W - 4, 4, { align: 'right', color: C.steel })
}

// Placed by hand, around where the words go.
const TITLE_ROCKS = [[18, 70, 10, 1], [146, 56, 7, 2], [138, 148, 5, 0], [24, 132, 4, 3], [150, 172, 10, 0], [12, 182, 7, 2], [120, 8, 4, 1]]

function title(ctx, game, best, t) {
  TITLE_ROCKS.forEach(([x, y, r, look]) => rock(ctx, x, y, r, look))
  write(ctx, t.title[0], W / 2, 22, { size: 2, color: C.white, shadow: C.blood })
  write(ctx, t.title[1], W / 2, 42, { size: 3, color: C.yellow, shadow: C.blood })
  t.start.forEach((line, i) => write(ctx, line, W / 2, 86 + i * 11))
  write(ctx, t.steer, W / 2, 116, { color: C.mid })
  if (best) write(ctx, `${t.best} ${best}`, W / 2, 132, { color: C.green })
  rocket(ctx, game, 1)
}

/** The route as a dotted line, `shown` of the way up. */
function dotted(ctx, route, shown) {
  const upto = Math.floor((route.length - 1) * shown)
  let n = 0
  for (let i = 0; i < upto; i++) {
    const [a, b] = [route[i], route[i + 1]]
    const length = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))
    for (let k = 0; k < length; k++, n++) {
      if (n % 4 > 1) continue
      const x = Math.round(a.x + (b.x - a.x) * k / length)
      const y = Math.round(a.y + (b.y - a.y) * k / length)
      dot(ctx, x, y, C.green)
    }
  }
}

const HEAT = [C.white, C.yellow, C.orange, C.red, C.blood, C.far]

function explosion(ctx, x, y, age) {
  if (age > 1.1) return
  // Debris that slows as it goes, cooling through the palette.
  for (let i = 0; i < 46; i++) {
    const a = noise(i, 3) * Math.PI * 2
    const far = (8 + noise(3, i) * 24) * (1 - Math.exp(-age * 4))
    const life = age / (0.5 + noise(i, i) * 0.6)
    if (life >= 1) continue
    const s = life < 0.35 && i % 3 === 0 ? 3 : life < 0.6 ? 2 : 1
    dot(ctx, Math.round(x + Math.cos(a) * far), Math.round(y + Math.sin(a) * far), HEAT[Math.floor(life * HEAT.length)], s, s)
  }
}

/** What is left where the rocket was: scorched pieces of it. */
function wreck(ctx, x, y) {
  const pieces = [[-7, -4, C.red], [-6, -3, C.blood], [5, -6, C.white], [6, -6, C.steel], [7, 4, C.red], [-4, 6, C.steel], [1, -9, C.red], [-1, 1, C.orange], [2, 3, C.far], [-3, -1, C.far]]
  pieces.forEach(([dx, dy, color]) => dot(ctx, x + dx, y + dy, color, 2, 2))
}

function over(ctx, view, t) {
  const { game, best, record, route, age, calm } = view
  const [x, y] = [Math.round(game.x), Math.round(game.y)]
  dotted(ctx, route, calm ? 1 : Math.min(1, Math.max(0, (age - 0.6) / 0.9)))
  if (age > 0.35) wreck(ctx, x, y)
  explosion(ctx, x, y, age)
  if (!calm && age < 0.08) dot(ctx, 0, 0, 'rgba(255, 244, 214, .75)', W, H)
  if (age < 0.5) return
  // All the words go at the top: the wreck and the route are down below.
  const ready = age >= 1.3
  panel(ctx, 6, 8, W - 12, !ready ? 46 : route.length ? 74 : 63)
  write(ctx, t.crashed, W / 2, 14, { size: 2, color: C.red })
  write(ctx, String(scoreOf(game)), W / 2, 33, { color: C.yellow })
  write(ctx, record ? t.record : `${t.best} ${best}`, W / 2, 43, { color: record ? C.green : C.steel })
  if (!ready) return
  write(ctx, t.again, W / 2, 58)
  if (route.length) write(ctx, t.route, W / 2, 69, { color: C.green })
}

/** One whole frame of whatever is going on. */
export function draw(ctx, view) {
  const { phase, game, best, language, age, calm } = view
  const t = TEXT[language] ?? TEXT.en
  ctx.save()
  if (phase === 'over' && !calm && age < 0.35) {
    dot(ctx, 0, 0, C.sky, W, H)
    ctx.translate(Math.round(Math.sin(age * 90) * 3 * (1 - age / 0.35)), Math.round(Math.cos(age * 70) * 2 * (1 - age / 0.35)))
  }
  sky(ctx, game.dist)
  if (phase === 'ready') title(ctx, game, best, t)
  else {
    for (const o of game.rocks) {
      const y = screenY(game, o)
      if (y > -o.r - 2) rock(ctx, o.x, y, o.r, o.look % 4)
    }
    if (phase === 'over') over(ctx, view, t)
    else {
      rocket(ctx, game, Math.floor(game.time * 18) % FLAMES.length)
      hud(ctx, game, best, t)
    }
  }
  if (phase === 'paused') {
    panel(ctx, 24, 70, W - 48, 42)
    write(ctx, t.paused, W / 2, 78, { size: 2, color: C.yellow })
    write(ctx, t.resume, W / 2, 99)
  }
  ctx.restore()
}

/** Makes every rock before it is needed, so none is drawn mid-flight. */
export const prepare = () => RADII.forEach((r) => [0, 1, 2, 3].forEach((look) => sprite(r, look)))
