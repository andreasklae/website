// The tools the wall's tapestry is drawn with.
//
// Everything here is a shape, never a picture: the drawing has no resolution
// of its own and can be painted at whatever size the wall is looked at.

/** The drawing's own units. It repeats every WIDTH; HEIGHT is floor to ceiling. */
export const WIDTH = 2500
export const HEIGHT = 1000

export function rngFrom(seed) {
  let a = (seed * 2654435761) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const pick = (rng, list) => list[Math.floor(rng() * list.length)]

/** Two '#rrggbb' colours mixed. Distance is painted by mixing towards the sky. */
export function mix(a, b, t) {
  const p = (s, i) => parseInt(s.slice(i, i + 2), 16)
  return '#' + [1, 3, 5]
    .map((i) => Math.round(lerp(p(a, i), p(b, i), t)).toString(16).padStart(2, '0'))
    .join('')
}

/**
 * The full-size drawing a tapestry is woven from is called its cartoon.
 *
 * It is a list, back to front, of things that each know how far they reach.
 * The wall is painted one narrow strip at a time, so anything outside a strip
 * is skipped, and anything over the edge of the repeat is painted again on the
 * other side. That is the whole of what makes the pattern seamless: no element
 * has to know there is an edge.
 */
export class Cartoon {
  constructor() { this.items = [] }

  /** `draw(ctx, rng)`: the rng is the item's own, so every strip agrees. */
  add(x0, x1, draw) {
    this.items.push({ x0, x1, draw, seed: this.items.length + 1 })
  }

  /** Paint what falls between two x's, in drawing units. */
  paint(ctx, from, to) {
    for (const item of this.items) {
      for (let k = Math.ceil((from - item.x1) / WIDTH); k * WIDTH + item.x0 < to; k++) {
        ctx.save()
        ctx.translate(k * WIDTH, 0)
        item.draw(ctx, rngFrom(item.seed))
        ctx.restore()
      }
    }
  }
}

/** A smooth curve through points, onto a context or a Path2D. */
export function curve(path, pts, closed = false) {
  const n = pts.length
  const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)])
  path.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    path.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6,
      c[0], c[1],
    )
  }
  if (closed) path.closePath()
}

export function shape(ctx, pts, fill) {
  ctx.beginPath()
  curve(ctx, pts, true)
  ctx.fillStyle = fill
  ctx.fill()
}

export function poly(ctx, pts, fill) {
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

/** Points along a smooth curve, each with its direction. */
export function along(pts, steps) {
  const out = []
  const at = (i) => pts[clamp(i, 0, pts.length - 1)]
  for (let s = 0; s <= steps; s++) {
    const u = (s / steps) * (pts.length - 1)
    const i = Math.min(Math.floor(u), pts.length - 2)
    const t = u - i
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t
      + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
      + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
    out.push([f(0), f(1)])
  }
  return out.map((p, i) => {
    const q = out[Math.max(0, i - 1)], r = out[Math.min(out.length - 1, i + 1)]
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1
    return { x: p[0], y: p[1], tx: (r[0] - q[0]) / l, ty: (r[1] - q[1]) / l, t: i / steps }
  })
}

/**
 * Hatching: slivers of one colour let into another.
 *
 * A weaver cannot blend. Two wools are carried past each other in long thin
 * teeth, and from across the room the eye does the rest. It is what makes a
 * tapestry look like one, so every change of tone in the drawing is made of it.
 */
export function sliver(ctx, x, y, angle, length, width) {
  const c = Math.cos(angle), s = Math.sin(angle)
  ctx.moveTo(x - c * length / 2, y - s * length / 2)
  ctx.lineTo(x - s * width / 2, y + c * width / 2)
  ctx.lineTo(x + c * length / 2, y + s * length / 2)
  ctx.lineTo(x + s * width / 2, y - c * width / 2)
  ctx.closePath()
}

/** Many slivers in one fill. `place(rng, i)` gives [x, y, angle, length, width]. */
export function hatch(ctx, rng, count, fill, place) {
  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    const p = place(rng, i)
    if (p) sliver(ctx, ...p)
  }
  ctx.fillStyle = fill
  ctx.fill()
}
