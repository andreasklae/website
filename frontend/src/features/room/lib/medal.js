// A medal from the Norwegian championships in gymnastics, after a photograph.
//
// Struck gold: the word NORGESMESTER round the top, laurel up both sides, and
// the federation's plate in the middle. A second line of text along the foot
// cannot be read in the photograph, so it is left off.

import { BufferGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, Shape, ExtrudeGeometry, Path, Vector2 } from 'three'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { seeded } from '../../photography/album3d/lib/material.js'

/** Its radius, and how thick it is. 65 mm across. */
export const MEDAL = { r: 0.175, thick: 0.026 }
/** Where the ribbon goes through, above the middle, and how wide it is. */
export const SLOT = { y: 0.222, w: 0.15 }
/** How far up from the slot the ribbon runs to the peg it hangs on. */
export const DROP = 0.62

const FACE = 0.158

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
  return build.build()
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
 * What stands up from the face, as grey: white is highest. The relief is worked
 * out from it. `back` is plain, with a wreath.
 */
export function paintRelief(ctx, s, back = false) {
  ctx.fillStyle = '#4a4a4a'
  ctx.fillRect(0, 0, s, s)
  const c = s / 2
  ctx.strokeStyle = '#8c8c8c'
  ctx.lineWidth = s * 0.008
  ctx.beginPath()
  ctx.arc(c, c, s * 0.475, 0, 7)
  ctx.stroke()

  // Laurel: a stalk up each side, with leaves in pairs.
  const from = back ? 0.03 : 0.06
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#a8a8a8'
    ctx.lineWidth = s * 0.008
    ctx.beginPath()
    const at = (t) => {
      const a = Math.PI / 2 + side * (from + t * (back ? 2.3 : 1.35))
      return [c + Math.cos(a) * s * 0.35, c + Math.sin(a) * s * 0.35, a]
    }
    each(40, (i) => { const [x, y] = at(i / 39); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
    ctx.stroke()
    const count = back ? 13 : 9
    each(count, (i) => {
      const [x, y, a] = at((i + 0.6) / count)
      const along = a + (side * Math.PI) / 2
      for (const out of [-1, 1]) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(along + out * 0.42)
        const len = s * (0.072 - i * 0.0018)
        const g = ctx.createLinearGradient(0, -len * 0.2, 0, len * 0.2)
        g.addColorStop(0, '#b8b8b8'); g.addColorStop(0.5, '#f2f2f2'); g.addColorStop(1, '#9c9c9c')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0)
        ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0)
        ctx.fill()
        ctx.restore()
      }
    })
  }
  if (back) { sandblast(ctx, s); return }

  const word = 'NORGESMESTER'
  ctx.fillStyle = '#ececec'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${s * 0.088}px "Helvetica Neue", Arial, sans-serif`
  each(word.length, (i) => {
    const a = (i - (word.length - 1) / 2) * 0.205
    ctx.save()
    ctx.translate(c + Math.sin(a) * s * 0.4, c - Math.cos(a) * s * 0.4)
    ctx.rotate(a)
    ctx.fillText(word[i], 0, 0)
    ctx.restore()
  })
  // The plate stands proud of all of it.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(c - PLATE.w * s / 2, c - PLATE.up * s, PLATE.w * s, PLATE.h * s)
  sandblast(ctx, s)
}

const PLATE = { w: 0.29, h: 0.46, up: 0.265 }

/** What the medal is struck in. */
export const GOLD = '#e2b04e'

/** The face's colour: bare gold, but for the plate, which is enamelled. */
export function paintEnamel(ctx, s) {
  ctx.fillStyle = GOLD
  ctx.fillRect(0, 0, s, s)
  const c = s / 2
  const [x, y, w, h] = [c - (PLATE.w * s) / 2, c - PLATE.up * s, PLATE.w * s, PLATE.h * s]
  const b = s * 0.012
  ctx.fillStyle = '#eef0f6'
  ctx.fillRect(x + b, y + b, w - b * 2, h - b * 2)
  const X = (u) => x + u * w
  const Y = (v) => y + v * h
  ctx.lineCap = 'round'
  const stroke = (colour, wide, pts) => {
    ctx.strokeStyle = colour
    ctx.lineWidth = wide * s
    ctx.beginPath()
    ctx.moveTo(X(pts[0]), Y(pts[1]))
    for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(X(pts[i]), Y(pts[i + 1]), X(pts[i + 2]), Y(pts[i + 3]))
    ctx.stroke()
  }
  // A gymnast with arms held out: two long curves, one of them red at the waist.
  stroke('#20232c', 0.008, [0.14, 0.16, 0.36, 0.13, 0.5, 0.2, 0.64, 0.13, 0.88, 0.2])
  stroke('#20232c', 0.013, [0.4, 0.2, 0.62, 0.42, 0.16, 0.73])
  stroke('#20232c', 0.011, [0.62, 0.2, 0.42, 0.44, 0.7, 0.74])
  stroke('#c22a30', 0.013, [0.58, 0.27, 0.47, 0.4, 0.56, 0.55])
  stroke('#c22a30', 0.008, [0.56, 0.55, 0.72, 0.6, 0.66, 0.5])
  ctx.fillStyle = '#20232c'
  ctx.beginPath()
  ctx.arc(X(0.51), Y(0.095), s * 0.014, 0, 7)
  ctx.fill()
  ctx.fillRect(X(0.12), Y(0.8), w * 0.76, s * 0.006)
  ctx.font = `700 ${s * 0.046}px "Helvetica Neue", Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('N.G.T.F.', X(0.5), Y(0.895), w * 0.76)
}
