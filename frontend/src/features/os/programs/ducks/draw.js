// One frame, from the sky forward.
import { FLIGHT, H, HORIZON, LAYERS, ROUND, W, place, waveY } from './rules.js'
import { measure, text } from './font.js'
import { sprite, target } from './sprites.js'
import { paintScenery } from './scenery.js'
import { gunLine, paintDeck, paintGun } from './ship.js'
import { WORDS } from './words.js'

const SEA = ['#8aa6ae', '#71959f', '#5b8494', '#477389', '#38647d', '#2d566f', '#244861', '#1d3c54', '#173248', '#12293d']
const GLINT = ['#f6d9ac', '#e6d6bc', '#a9c4c8', '#86adb9', '#6d98aa', '#598399', '#487089', '#3b5f78', '#315269', '#29465c']

/** Scenery and deck are painted once and then stamped on each frame. */
export function createLayers() {
  const make = (paint) => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    paint(c.getContext('2d'))
    return c
  }
  return { back: make(paintScenery), deck: make(paintDeck) }
}

const px = (ctx, color, x, y, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h) }

function wave(ctx, l, t) {
  const below = l + 1 < LAYERS.length ? LAYERS[l + 1].y + LAYERS[l + 1].amp * 1.5 + 2 : H
  for (let x = 0; x < W; x += 2) {
    const y = Math.round(waveY(l, x, t))
    px(ctx, SEA[l], x, y, 2, Math.ceil(below) - y)
    // Light catches the tops of the crests, warmest under the sun.
    const crest = waveY(l, x, t) < LAYERS[l].y - LAYERS[l].amp * 0.55
    if (crest) px(ctx, Math.abs(x - 180) < 14 + l * 3 ? '#ffe3ad' : GLINT[l], x, y, 2, 1)
  }
  // Ripples drifting with their own layer, faster nearer the ship.
  const gap = 23 + l * 5
  for (let i = -1; i * gap < W + gap; i++) {
    const x = Math.round(i * gap + ((t * (2 + l * 1.6) + l * 37) % gap))
    const y = Math.round(waveY(l, x, t)) + 3 + ((i * 7 + l * 3) & 3)
    px(ctx, GLINT[l], x, y, 2 + Math.floor(l / 2), 1)
    if (Math.abs(x - 180) < 12 + l * 4) px(ctx, '#f4cf9c', x + 1, y - 1, 3 + Math.floor(l / 3), 1)
  }
}

function floater(ctx, g, f) {
  const p = place(f, g.t)
  const flip = f.vx < 0
  const age = f.hitAt === null ? 0 : g.t - f.hitAt
  if (f.kind === 'target') {
    if (f.hitAt === null) target(ctx, f.size, p.x, p.y)
  } else if (f.hitAt !== null) {
    // Over it goes: on its side, then belly up, then under.
    const roll = age < 0.12 ? 1 : 2
    sprite(ctx, f.kind, f.size, p.x, p.y + Math.round(Math.max(0, age - 0.55) * p.h * 2), { flip, roll })
  } else {
    const sulking = f.sulkAt !== null && g.t - f.sulkAt < 2
    // Offended: it turns its back on you.
    sprite(ctx, f.kind, f.size, p.x, p.y, { flip: sulking ? !flip : flip })
    if (sulking) {
      px(ctx, '#e0393e', p.left - 1, p.top - 1, 2, 5)
      px(ctx, '#e0393e', p.left - 3, p.top + 1, 6, 1)
    }
    if (f.kind === 'gold') {
      // A glint that hops from side to side, so it is never taken for a yellow one.
      const [dx, dy] = Math.floor(g.t * 5) % 2 ? [-p.w / 2 - 2, -p.h + 2] : [p.w / 2 + 1, -p.h / 2]
      const [x, y] = [Math.round(p.x + dx), Math.round(p.y + dy)]
      px(ctx, '#fff6c0', x - 2, y, 5, 1)
      px(ctx, '#fff6c0', x, y - 2, 1, 5)
    }
  }
  // Foam where it meets the water.
  if (f.hitAt === null) {
    const y = Math.round(p.bottom)
    px(ctx, '#d8ecee', p.left - 1, y, 3, 1)
    px(ctx, '#d8ecee', p.left + p.w - 2, y, 3, 1)
  }
}

const rnd = (seed, i) => ((Math.imul(seed * 31 + i + 1, 2654435761) >>> 8) % 1000) / 1000

/** Splashes, splinters and words, each worked out from its age alone. */
function effect(ctx, g, e) {
  const age = g.t - e.at
  const x = Math.round(e.x)
  const y = Math.round(e.y)
  if (e.kind === 'splash') {
    if (age > 0.4) return
    const up = Math.round(Math.sin((age / 0.4) * Math.PI) * 6)
    px(ctx, '#eaf6f6', x, y - up, 1, up)
    px(ctx, '#b9d8de', x - 1 - Math.round(age * 12), y - Math.round(up / 2), 1, 2)
    px(ctx, '#b9d8de', x + 1 + Math.round(age * 12), y - Math.round(up / 2), 1, 2)
    px(ctx, '#d8ecee', x - 2 - Math.round(age * 10), y, 5 + Math.round(age * 20), 1)
    return
  }
  if (e.kind === 'shatter' && age < 0.9) {
    for (let i = 0; i < 14; i++) {
      const vx = (rnd(e.seed, i) - 0.5) * 70
      const vy = -20 - rnd(e.seed, i + 20) * 55
      const long = Math.floor(age * 14 + i) % 2
      const color = ['#b98252', '#7d5335', '#d8a56c', '#e0393e', '#f7f1e6'][i % 5]
      px(ctx, color, Math.round(x + vx * age), Math.round(y + vy * age + 90 * age * age), long ? 4 : 2, long ? 2 : 3)
    }
  }
  if (e.kind === 'quack' && age < 0.5) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      px(ctx, e.gold ? '#ffd438' : '#fff8ec', Math.round(x + Math.cos(a) * age * 34), Math.round(y + Math.sin(a) * age * 22 + age * age * 40), 2, 2)
    }
  }
}

function labels(ctx, g, words) {
  for (const e of g.effects) {
    const age = g.t - e.at
    if (e.kind === 'splash' || age > 1) continue
    const rise = Math.round(age * 14)
    const said = e.kind === 'quack' ? words.quack : e.kind === 'friend' ? words.huff : null
    const half = measure(said ?? '+000') / 2 + 4
    const x = Math.round(Math.min(W - half, Math.max(half, e.x)))
    const y = Math.max(34, Math.round(e.y) - 25 - rise)
    if (said) {
      px(ctx, '#1c1b2a', x - half, y - 4, half * 2, 15)
      px(ctx, '#fff8ec', x - half + 1, y - 3, half * 2 - 2, 13)
      px(ctx, '#1c1b2a', x - 1, y + 11, 3, 2)
      text(ctx, said, x, y, { color: '#1c1b2a', shadow: null, align: 0.5 })
    }
    const points = `${e.points > 0 ? '+' : ''}${e.points}`
    text(ctx, points, x, y - 12, { color: e.points < 0 ? '#ff7b72' : e.gold ? '#ffd438' : '#fff', align: 0.5 })
  }
}

function tracers(ctx, g, kick, calm) {
  const gun = gunLine(g.aim, kick)
  for (const b of g.bullets) {
    const k = Math.min(1, (g.t - b.at) / FLIGHT)
    for (let i = 0; i < 9; i++) {
      const j = k - i * 0.028
      if (j < 0) break
      const size = j < 0.4 ? 2 : 1
      px(ctx, i < 2 ? '#fffbe0' : i < 5 ? '#ffd04a' : '#ff7a2f', Math.round(gun.mx + (b.x - gun.mx) * j), Math.round(gun.my + (b.y - gun.my) * j), size, size)
    }
  }
  const last = g.bullets[g.bullets.length - 1]
  if (!calm && last && g.t - last.at < 0.035) {
    const [x, y] = [Math.round(gun.mx + gun.ux * 3), Math.round(gun.my + gun.uy * 3)]
    px(ctx, '#ffb43a', x - 5, y - 1, 11, 3)
    px(ctx, '#ffb43a', x - 1, y - 5, 3, 11)
    px(ctx, '#fff3b0', x - 2, y - 2, 5, 5)
  }
}

function crosshair(ctx, aim, jammed) {
  const x = Math.round(aim.x)
  const y = Math.round(aim.y)
  const arm = (color, grow) => {
    for (const [dx, dy, w, h] of [[-8, 0, 5, 1], [4, 0, 5, 1], [0, -8, 1, 5], [0, 4, 1, 5], [0, 0, 1, 1]]) {
      px(ctx, color, x + dx - grow, y + dy - grow, w + grow * 2, h + grow * 2)
    }
  }
  arm('#10141d', 1)
  arm(jammed ? '#ff6a4d' : '#fff', 0)
}

function hud(ctx, g, words, best, calm) {
  px(ctx, '#10192c99', 0, 0, W, 15)
  text(ctx, `${words.score} ${g.score}`, 6, 4)
  const left = Math.ceil(g.left)
  text(ctx, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, W / 2, 4, { color: left <= 10 ? '#ff9a7a' : '#ffe9b8', align: 0.5 })
  text(ctx, `${words.best} ${Math.max(best, g.score)}`, W - 6, 4, { align: 1 })
  px(ctx, '#e0b84e', 0, 15, Math.round((W * g.left) / ROUND), 1)

  px(ctx, '#10141d', 44, 228, 72, 10)
  px(ctx, '#2c3342', 46, 230, 68, 6)
  px(ctx, g.jammed || g.heat > 0.8 ? '#ff5a3a' : g.heat > 0.55 ? '#ffa23a' : '#7fd07a', 46, 230, Math.round(68 * g.heat), 6)
  text(ctx, words.heat, 44, 218, { color: '#fff' })
  if (g.jammed) {
    if (calm || Math.floor(g.t * 5) % 2) text(ctx, words.hot, W / 2, 22, { color: '#ff7b5a', align: 0.5 })
    const gun = gunLine(g.aim)
    for (let i = 0; i < 4; i++) {
      const a = (g.t * 1.4 + i / 4) % 1
      px(ctx, '#e8eef2b0', Math.round(gun.mx + Math.sin(a * 9 + i) * 3), Math.round(gun.my - 4 - a * 18), 2 + (i % 2), 2)
    }
  }
}

function panel(ctx, x, y, w, h) {
  px(ctx, '#0b1220', x - 1, y - 1, w + 2, h + 2)
  px(ctx, '#e9edee', x, y, w, h)
  px(ctx, '#142340ee', x + 2, y + 2, w - 4, h - 4)
  px(ctx, '#c8313f', x + 2, y + 2, w - 4, 2)
  px(ctx, '#1d3f7c', x + 2, y + 4, w - 4, 2)
}

function titleCard(ctx, words) {
  panel(ctx, 34, 14, 252, 76)
  text(ctx, words.title, W / 2, 26, { size: 3, color: '#ffd438', shadow: '#8a3b12', align: 0.5 })
  text(ctx, words.ship, W / 2, 55, { color: '#cfe0ee', align: 0.5 })
  text(ctx, words.start, W / 2, 68, { align: 0.5 })
  text(ctx, words.help, W / 2, 79, { color: '#93a9c4', align: 0.5 })

  // What to hit and what to leave be.
  panel(ctx, 56, 128, 208, 52)
  text(ctx, words.shoot, 108, 137, { color: '#8fe08a', align: 0.5 })
  text(ctx, words.spare, 212, 137, { color: '#ff8b80', align: 0.5 })
  px(ctx, '#3a4d6e', 160, 137, 1, 37)
  sprite(ctx, 'duck', 'm', 82, 171)
  target(ctx, 'm', 108, 173)
  sprite(ctx, 'gold', 'm', 137, 171)
  sprite(ctx, 'puffin', 'm', 188, 172)
  sprite(ctx, 'seal', 'm', 232, 173)
}

/** `screen` is 'title', 'playing', 'paused' or 'over'. */
export function draw(ctx, layers, g, { screen, language, best, record, calm }) {
  const words = WORDS[language] ?? WORDS.en
  const playing = screen === 'playing'
  const last = g.bullets[g.bullets.length - 1]
  const kick = last && g.t - last.at < 0.05 ? 3 : 0
  ctx.imageSmoothingEnabled = false
  ctx.save()
  px(ctx, '#000', 0, 0, W, H)
  if (kick && playing && !calm) ctx.translate(0, 1)
  ctx.drawImage(layers.back, 0, 0)
  px(ctx, SEA[0], 0, HORIZON, W, H - HORIZON)
  // Each layer of sea, then whatever floats on it, so the next one laps over it.
  LAYERS.forEach((_, l) => {
    wave(ctx, l, g.t)
    if (screen !== 'title') for (const f of g.floaters) if (f.layer === l) floater(ctx, g, f)
  })
  if (screen !== 'title') for (const e of g.effects) effect(ctx, g, e)
  ctx.drawImage(layers.deck, 0, 0)
  if (screen !== 'title') tracers(ctx, g, kick, calm)
  paintGun(ctx, g.aim, g.heat, kick)
  ctx.restore()

  if (screen === 'title') {
    titleCard(ctx, words)
    if (best) text(ctx, `${words.best} ${best}`, W / 2, 98, { color: '#fff', align: 0.5 })
    return
  }
  labels(ctx, g, words)
  hud(ctx, g, words, best, calm)
  if (playing) crosshair(ctx, g.aim, g.jammed)
  if (screen === 'paused') {
    panel(ctx, 66, 86, 188, 56)
    text(ctx, words.paused, W / 2, 100, { size: 2, color: '#ffd438', align: 0.5 })
    text(ctx, words.resume, W / 2, 124, { align: 0.5 })
  }
  if (screen === 'over') {
    panel(ctx, 66, 46, 188, 122)
    text(ctx, words.over, W / 2, 59, { color: '#cfe0ee', align: 0.5 })
    text(ctx, words.score, W / 2, 76, { align: 0.5 })
    text(ctx, String(g.score), W / 2, 90, { size: 4, color: '#ffd438', shadow: '#8a3b12', align: 0.5 })
    text(ctx, record ? words.record : `${words.best} ${best}`, W / 2, 128, { color: record ? '#8fe08a' : '#93a9c4', align: 0.5 })
    text(ctx, words.again, W / 2, 150, { align: 0.5 })
  }
}
