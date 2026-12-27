// The card index: a frame with a drum across it, and cards that fall over one
// by one as it is turned. Origin on the desk; it faces +z.

import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { CONTACTS } from './contacts.js'

export const CARD = { w: 0.86, h: 0.5 }
/** The drum: how high it is, and how far out from its middle a card starts. */
export const DRUM = { y: 0.3, r: 0.045 }
/** The tab that stands up from a card, with its letter. */
const TAB = { w: 0.13, h: 0.075 }

const rad = (d) => (d * Math.PI) / 180
const smooth = (t) => t * t * (3 - 2 * t)

/** The blank cards, behind and in front: the first of them, and how they go on. */
const BEHIND = { from: -52, step: -4.2, count: 11 }
const BEFORE = { from: 102, step: 3, count: 4 }

/** How far past the one being read a card lies before it is on its way round. */
const OVER = 1.5
/** How many cards behind the one being read card `i` is, `at` being read, on a wheel of `n`. */
export const behind = (i, at, n) => ((((i - at + OVER) % n) + n) % n) - OVER

/**
 * How far a card leans, from standing up straight: toward you is positive. `k`
 * is how many of the wheel's `n` cards it is behind the one being read, and may
 * be in between. It sinks in among the blank ones in front, and comes up from
 * among those behind, so nobody sees it get from the one to the other.
 */
export function leanOf(k, n) {
  if (k <= -1) return rad(86 + (BEFORE.from - 86) * Math.min(1, (-k - 1) / (OVER - 1)))
  if (k < 0) return rad(-14 + 100 * smooth(-k))
  const lean = (x) => -14 - 5 * smooth(Math.min(x, 1)) - 3.6 * Math.max(0, x - 1)
  const up = n - 2
  if (k <= up) return rad(lean(k))
  return rad(lean(up) + (BEHIND.from - lean(up)) * Math.min(1, (k - up) / (2 - OVER)))
}

/** Puts a card in its place, as a matrix. */
export const cardAt = (lean) => new Matrix4().makeRotationX(lean).setPosition(0, DRUM.y, 0)

/** Rows on the sheet the cards are printed on: one each, and one that is blank but for the tabs. */
const ROWS = CONTACTS.length + 1

/** One card, standing on the drum. Its back is blank. */
export function cardGeometry(i, blank = false) {
  const { w, h } = CARD
  const y = DRUM.r
  const position = []
  const uv = []
  const normal = []
  /** A rectangle, showing the part [u0, v0, u1, v1] of the sheet, down from its top. */
  const face = ([x0, y0, x1, y1], [u0, v0, u1, v1], front) => {
    const [l, r] = front ? [x0, x1] : [x1, x0]
    const z = front ? 0.002 : -0.002
    for (const [x, up] of [[l, 0], [r, 0], [r, 1], [l, 0], [r, 1], [l, 1]]) {
      position.push(x, up ? y1 : y0, z)
      uv.push(x === l ? u0 : u1, 1 - (up ? v0 : v1))
      normal.push(0, 0, front ? 1 : -1)
    }
  }
  const row = (n, from = 0, to = 1) => [0.002, (n + from) / ROWS, 0.998, (n + to) / ROWS]
  const plain = row(ROWS - 1, 0.3, 0.98)
  const card = [-w / 2, y, w / 2, y + h]
  face(card, blank ? plain : row(i, 0.002, 0.998), true)
  face(card, plain, false)
  // Each tab a step along from the last, so that all can be read at once.
  const step = i % (ROWS - 1)
  const x = -w / 2 + 0.05 + (step * (w - 0.1 - TAB.w)) / (ROWS - 2)
  const tab = [x, y + h - 0.002, x + TAB.w, y + h + TAB.h]
  const cell = blank ? ROWS - 1 : i
  const letter = [cell / ROWS, (ROWS - 1) / ROWS, (cell + 1) / ROWS, (ROWS - 1 + 0.16) / ROWS]
  face(tab, letter, true)
  face(tab, plain, false)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}

/** The rest of the cards, which are only there to be a pile: before and after. */
export function otherCards() {
  const build = new Assembly()
  const put = (lean, n) => {
    const card = cardGeometry(n * 2 + 1, true)
    const shade = 0.93 + ((n * 7) % 5) * 0.016
    build.add(card, cardAt(rad(lean)), `rgb(${[255, 250, 238].map((v) => Math.round(v * shade)).join(',')})`)
    card.dispose()
  }
  for (const { from, step, count } of [BEHIND, BEFORE]) {
    for (let i = 0; i < count; i++) put(from + i * step, i)
  }
  return build.build()
}

/** `dull` is what is painted black, `bright` what is steel. */
export function frame() {
  const dull = new Assembly()
  const bright = new Assembly()
  const put = (into, g, m, c) => { into.add(g, m, c); g.dispose() }
  const at = (x, y, z) => new Matrix4().makeTranslation(x, y, z)
  const across = (x, y, z) => new Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, y, z)
  put(dull, new RoundedBoxGeometry(1.08, 0.05, 0.86, 3, 0.02), at(0, 0.03, 0), '#232427')
  put(dull, new RoundedBoxGeometry(1.08, 0.075, 0.05, 3, 0.02), at(0, 0.06, 0.41), '#232427')
  for (const s of [-1, 1]) {
    put(dull, new RoundedBoxGeometry(0.035, 0.32, 0.2, 3, 0.014), at(s * 0.5, 0.19, 0), '#232427')
    put(dull, new CylinderGeometry(0.105, 0.105, 0.075, 32), across(s * 0.575, DRUM.y, 0), '#1a1b1d')
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      put(dull, new BoxGeometry(0.07, 0.012, 0.012), at(s * 0.575, DRUM.y + Math.cos(a) * 0.106, Math.sin(a) * 0.106), '#2f3033')
    }
    put(bright, new CylinderGeometry(0.05, 0.05, 0.012, 24), across(s * 0.617, DRUM.y, 0), '#c9c6bd')
  }
  put(bright, new CylinderGeometry(0.03, 0.03, 0.96, 20), across(0, DRUM.y, 0), '#b9b6ae')
  return { dull: dull.build(), bright: bright.build() }
}

export const PRINT = { w: 860, h: 500, rows: ROWS }

/** All the cards on one sheet, in the visitor's language. */
export function paintCards(ctx, language) {
  const { w, h } = PRINT
  const type = '"Courier New", Courier, monospace'
  for (let i = 0; i < ROWS; i++) {
    const y = i * h
    ctx.fillStyle = '#f6efdd'
    ctx.fillRect(0, y, w, h)
    if (i === ROWS - 1) {
      // The tabs, along the top of the blank one.
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let c = 0; c < ROWS; c++) {
        ctx.fillStyle = c < CONTACTS.length ? '#b23a2c' : '#d9cba8'
        ctx.fillRect((c * w) / ROWS, y, w / ROWS, h * 0.17)
        ctx.fillStyle = '#fdf6e6'
        ctx.font = `700 62px ${type}`
        ctx.fillText(CONTACTS[c]?.tab ?? '', ((c + 0.5) * w) / ROWS, y + h * 0.088)
      }
      continue
    }
    const { title, text, href } = CONTACTS[i]
    ctx.fillStyle = 'rgba(80,110,150,0.32)'
    for (let l = 0; l < 6; l++) ctx.fillRect(40, y + 178 + l * 46, w - 80, 2)
    ctx.fillStyle = 'rgba(178,58,44,0.75)'
    ctx.fillRect(40, y + 130, w - 80, 4)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#26221d'
    ctx.font = `700 62px ${type}`
    ctx.fillText(title[language] ?? title.en, 44, y + 96)
    ctx.font = `54px ${type}`
    ctx.fillText(text, 44, y + 258, w - 88)
    ctx.font = `30px ${type}`
    ctx.fillStyle = 'rgba(38,34,29,0.62)'
    ctx.fillText(href
      ? { en: 'click to open', no: 'klikk for å åpne' }[language] ?? 'click to open'
      : { en: 'click to copy', no: 'klikk for å kopiere' }[language] ?? 'click to copy', 44, y + 398)
  }
}
