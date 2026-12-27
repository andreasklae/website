// A medal from the Norwegian championships in gymnastics, after photographs.
//
// Struck gold: the word NORGESMESTER round the top, the federation's name round
// the foot, laurel up both sides, and in the middle the federation's plate: hard
// white enamel, its colours kept apart by thin lines of metal.

import {
  BoxGeometry, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, Path, PlaneGeometry, Shape,
  Vector2, Vector3,
} from 'three'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { seeded } from '../../photography/album3d/lib/material.js'

/** Its radius, and how thick it is. 65 mm across. */
export const MEDAL = { r: 0.175, thick: 0.026 }
/** Where the ribbon goes through, above the middle, and how wide it is. */
export const SLOT = { y: 0.222, w: 0.15 }
/** How far up from the slot the ribbon runs to the peg it hangs on. */
export const DROP = 0.62

const FACE = 0.158
/** The plate, in the medal's own measure: 22 by 28 mm of its 65. */
const PLATE = { w: 0.118, h: 0.154, y: 0.012, z: MEDAL.thick * 0.33 + 0.0042 }

/** The body: a rim standing round two sunk faces, and the bar at the top. */
export function medalBody() {
  const build = new Assembly()
  const { r, thick: t } = MEDAL
  const half = [[FACE, t * 0.32], [FACE + 0.004, t * 0.46], [r - 0.007, t * 0.5], [r - 0.002, t * 0.42], [r, t * 0.25]]
  const profile = [...half.map(([a, z]) => [a, -z]), ...half.reverse()]
  const g = new LatheGeometry(profile.map(([a, z]) => new Vector2(a, z)), 96)
  build.add(g, new Matrix4().makeRotationX(Math.PI / 2))
  g.dispose()
  // Wings out to either side of the slot, as on the real one.
  const bar = new Shape()
  bar.moveTo(-0.075, 0.15).lineTo(-0.128, 0.24).lineTo(-0.122, 0.25).lineTo(0.122, 0.25).lineTo(0.128, 0.24).lineTo(0.075, 0.15)
  const slot = new Path()
  slot.moveTo(-SLOT.w / 2 - 0.004, 0.214).lineTo(-SLOT.w / 2 - 0.004, 0.232).lineTo(SLOT.w / 2 + 0.004, 0.232).lineTo(SLOT.w / 2 + 0.004, 0.214)
  bar.holes.push(slot)
  const b = new ExtrudeGeometry(bar, { depth: 0.012, bevelEnabled: true, bevelSize: 0.0025, bevelThickness: 0.0025, bevelSegments: 2 })
  build.add(b, new Matrix4().makeTranslation(0, 0, -0.006))
  b.dispose()
  // The frame the enamel is poured into.
  const frame = new BoxGeometry(PLATE.w + 0.0045, PLATE.h + 0.0045, 0.006)
  build.add(frame, new Matrix4().makeTranslation(0, PLATE.y, PLATE.z - 0.0034))
  frame.dispose()
  return build.build()
}

/** The enamel: a hair higher in the middle than at its edges, as it sets. */
export function medalPlate() {
  const g = new PlaneGeometry(PLATE.w, PLATE.h, 10, 12)
  const p = g.attributes.position
  const n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i) / PLATE.w, p.getY(i) / PLATE.h]
    const v = new Vector3(x * 0.2, y * 0.24, 1).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  return g.translate(0, PLATE.y, PLATE.z)
}

/** One face, a disc with the picture square on it. */
export function medalFace(back = false) {
  const n = 72
  const position = []
  const normal = []
  const uv = []
  const s = back ? -1 : 1
  const z = s * MEDAL.thick * 0.33
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / n) * Math.PI * 2 * s)
    for (const [x, y] of [[0, 0], [Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)]]) {
      position.push(x * (FACE + 0.001), y * (FACE + 0.001), z)
      normal.push(0, 0, s)
      uv.push(0.5 + s * x * 0.5, 0.5 + y * 0.5)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}

/**
 * The ribbon, both ends of it, up from the slot and over a peg. The two lie
 * nearly on each other, one turned a little to each side.
 */
export function ribbon() {
  const position = []
  const uv = []
  const index = []
  const strip = (points) => {
    const start = position.length / 3
    let run = 0
    points.forEach(([x, y, z, w, turn], i) => {
      if (i) run += Math.hypot(x - points[i - 1][0], y - points[i - 1][1], z - points[i - 1][2])
      for (const s of [-1, 1]) {
        position.push(x + (s * w * Math.cos(turn)) / 2, y + (s * w * Math.sin(turn)) / 2, z)
        uv.push((s + 1) / 2, run)
      }
      if (i) {
        const a = start + (i - 1) * 2
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    })
  }
  const steps = 14
  const path = []
  const { y, w } = SLOT
  const side = (s, up) => {
    for (let i = 0; i <= steps; i++) {
      const t = up ? i / steps : 1 - i / steps
      const sway = s * Math.sin(t * Math.PI) * 0.03
      path.push([sway, y + t * DROP, s * (0.009 + 0.021 * t ** 3), w * (1 - 0.12 * Math.sin(t * Math.PI)), s * -0.07 * Math.sin(t * Math.PI)])
    }
  }
  side(1, true)
  // Over the peg.
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI
    path.push([0, y + DROP + Math.sin(a) * 0.03, Math.cos(a) * 0.03, w, 0])
  }
  side(-1, false)
  path.push([0, y - 0.004, 0, w, 0], [0, y, 0.009, w, 0])
  strip(path)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Red, with white, blue and white down the middle, and a ribbed weave. */
export function paintRibbon(ctx, w, h) {
  const bands = [[0, '#c9252f'], [0.33, '#f2f0ea'], [0.39, '#1f3a8c'], [0.61, '#f2f0ea'], [0.67, '#c9252f']]
  bands.forEach(([at, c], i) => {
    ctx.fillStyle = c
    ctx.fillRect(at * w, 0, ((bands[i + 1]?.[0] ?? 1) - at) * w + 1, h)
  })
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)'
    ctx.fillRect(0, y, w, 1.5)
  }
  for (const x of [0, w - 5]) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x, 0, 5, h) }
}

const each = (n, f) => { for (let i = 0; i < n; i++) f(i) }

/**
 * Roughens whatever is still flat ground. Straight into the pixels: drawn as
 * thousands of specks it held the page up for most of a second.
 */
function sandblast(ctx, s) {
  const image = ctx.getImageData(0, 0, s, s)
  const d = image.data
  const rnd = seeded(5)
  for (let y = 0; y < s; y += 2) {
    for (let x = 0; x < s; x += 2) {
      const g = rnd() * 26
      for (const i of [(y * s + x) * 4, (y * s + x + 1) * 4, ((y + 1) * s + x) * 4, ((y + 1) * s + x + 1) * 4]) {
        if (d[i] > 82) continue
        d[i] += g; d[i + 1] += g; d[i + 2] += g
      }
    }
  }
  ctx.putImageData(image, 0, 0)
}

/**
 * Letters along a circle, from the middle outwards, each as wide as it is.
 * Round the foot they stand with their feet outward.
 */
function around(ctx, s, word, { r, size, sweep, foot = false }) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${s * size}px "Helvetica Neue", Arial, sans-serif`
  const widths = [...word].map((c) => ctx.measureText(c).width)
  const loose = (sweep * r * s - widths.reduce((a, b) => a + b, 0)) / (word.length - 1)
  let along = -(sweep * r * s) / 2
  each(word.length, (i) => {
    const a = (along + widths[i] / 2) / (r * s)
    along += widths[i] + loose
    ctx.save()
    ctx.translate(s / 2 + Math.sin(a) * s * r, s / 2 + (foot ? 1 : -1) * Math.cos(a) * s * r)
    ctx.rotate(foot ? -a : a)
    ctx.fillText(word[i], 0, 0)
    ctx.restore()
  })
}

/** What is written on it. */
function lettering(ctx, s, colour) {
  ctx.fillStyle = colour
  around(ctx, s, 'NORGESMESTER', { r: 0.418, size: 0.088, sweep: 2.2 })
  around(ctx, s, 'NORGES GYMNASTIKK- OG TURNFORBUND', { r: 0.436, size: 0.05, sweep: 3.0, foot: true })
}

/**
 * What stands up from the face, as grey: white is highest. The relief is worked
 * out from it. `back` is plain, with a wreath.
 */
export function paintRelief(ctx, s, back = false) {
  ctx.fillStyle = '#4a4a4a'
  ctx.fillRect(0, 0, s, s)
  laurel(ctx, s, back)
  if (!back) lettering(ctx, s, '#ececec')
  sandblast(ctx, s)
}

/** A branch up each side, in overlapping pairs of leaves with a rib down each. */
function laurel(ctx, s, back, flat = null) {
  const c = s / 2
  const from = back ? 0.03 : 0.1
  const sweep = back ? 2.3 : 1.72
  const count = back ? 13 : 10
  for (const side of [-1, 1]) {
    const at = (t) => {
      const a = Math.PI / 2 + side * (from + t * sweep)
      return [c + Math.cos(a) * s * 0.318, c + Math.sin(a) * s * 0.318, a]
    }
    each(count, (i) => {
      const [x, y, a] = at(i / count)
      const along = a + (side * Math.PI) / 2
      const len = s * (0.094 - Math.abs(i / count - 0.45) * 0.03)
      for (const out of [-1, 1]) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(along + out * 0.36)
        const g = ctx.createLinearGradient(0, -len * 0.2, 0, len * 0.2)
        g.addColorStop(0, '#a0a0a0'); g.addColorStop(0.42, '#eeeeee'); g.addColorStop(0.5, '#8a8a8a')
        g.addColorStop(0.58, '#eeeeee'); g.addColorStop(1, '#a0a0a0')
        ctx.fillStyle = flat ?? g
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(len * 0.45, -len * 0.4, len, 0)
        ctx.quadraticCurveTo(len * 0.45, len * 0.4, 0, 0)
        ctx.fill()
        if (!flat) { ctx.strokeStyle = '#565656'; ctx.lineWidth = s * 0.003; ctx.stroke() }
        ctx.restore()
      }
    })
  }
}

const NAVY = '#1c3677'
const RED = '#cf2035'
/**
 * The mark of Norges Gymnastikk- og Turnforbund, drawn over the one on
 * gymogturn.no: a gymnast with arms out, whose body is two red arcs back to back.
 */
const MARK = {
  w: 723,
  h: 1000,
  shapes: [
    [NAVY, 'M318 72C300 72 290 55 291 40C294 12 315 0 335 0C368 0 388 25 388 52C388 84 368 105 345 105C330 105 318 100 313 95C335 92 352 75 350 52C349 32 335 22 322 26C308 31 304 45 309 56C312 64 318 66 318 72Z'],
    [NAVY, 'M35 106C70 92 160 91 235 91C290 93 313 120 313 170L312 238L283 195C280 150 265 131 225 131C160 128 80 114 35 106Z'],
    [NAVY, 'M722 153C640 138 500 115 400 110C350 108 325 140 325 190L325 240C335 258 350 270 367 277L373 205C375 165 390 147 425 145C500 145 650 158 722 158Z'],
    [NAVY, 'M273 291C300 330 310 370 308 415C295 540 180 690 78 777C70 770 68 750 70 737C200 600 275 470 270 320Z'],
    [RED, 'M131 67C250 170 318 290 318 410C316 560 260 680 185 767C290 700 350 600 352 480L352 350C320 210 220 110 131 67Z'],
    [RED, 'M511 105C430 140 370 240 351 350L351 480C353 505 362 525 376 538C360 536 349 538 349 547C352 625 440 735 511 776C458 706 415 640 389 553C405 566 420 570 437 569C475 567 498 545 497 512C497 475 482 453 452 453C420 454 408 480 415 500C420 515 435 520 445 526C443 515 437 508 441 495C446 478 462 480 463 500C464 525 452 543 435 543C400 535 383 480 383 415C383 300 430 180 511 105Z'],
  ],
}

/** What the medal is struck in. */
export const GOLD = '#e8bd62'

/** The face's colour: bare gold, a little darker in the hollows and brighter where it is rubbed. */
export function paintFace(ctx, s) {
  ctx.fillStyle = GOLD
  ctx.fillRect(0, 0, s, s)
  ctx.save()
  ctx.shadowColor = 'rgba(92,58,10,0.85)'
  ctx.shadowBlur = s * 0.009
  lettering(ctx, s, '#fff0bd')
  laurel(ctx, s, false, '#f6d78a')
  ctx.restore()
  laurel(ctx, s, false, '#f6d78a')
  lettering(ctx, s, '#fff0bd')
}

/**
 * The plate, painted three times over: its `colour`, its `finish` (green is how
 * rough, blue is how much of it is metal) and its `height`.
 */
const PLATE_INK = {
  colour: { white: '#f3f6fa', line: '#f0cf80', black: '#26272c' },
  finish: { white: 'rgb(0,16,0)', enamel: 'rgb(0,16,0)', line: 'rgb(0,60,225)', black: 'rgb(0,74,215)' },
  height: { white: '#8c8c8c', enamel: '#828282', line: '#ffffff', black: '#ffffff' },
}
/** How finely it is painted: it is what you look at when you hold the medal. */
export const PLATE_PX = [512, 668]

export function paintPlate(ctx, w, h, as) {
  const ink = PLATE_INK[as]
  ctx.fillStyle = ink.white
  ctx.fillRect(0, 0, w, h)
  const k = (h * 0.87) / MARK.h
  ctx.save()
  ctx.translate(w * 0.53 - (MARK.w * k) / 2, h * 0.06)
  ctx.scale(k, k)
  ctx.lineJoin = 'round'
  for (const [colour, d] of MARK.shapes) {
    const path = new Path2D(d)
    ctx.strokeStyle = ink.line
    ctx.lineWidth = 11
    ctx.stroke(path)
    ctx.fillStyle = ink.enamel ?? colour
    ctx.fill(path)
  }
  // The rule and the letters are metal, and blackened.
  ctx.fillStyle = ink.black
  ctx.fillRect(0, 826, 583, 17)
  ctx.font = '700 137px Verdana, "Helvetica Neue", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  each(4, (i) => ctx.fillText('NGTF'[i], [107, 242, 370, 487][i], 998, 104))
  ctx.restore()
}
