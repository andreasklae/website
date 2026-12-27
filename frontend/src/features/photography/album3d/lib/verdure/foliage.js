import { along, clamp, hatch, lerp, mix, rngFrom, shape } from './brush.js'

// Wools, dark to light, measured off the hanging this is drawn after.
export const OLIVE = ['#1a201c', '#262e26', '#39412f', '#575a3c', '#867c50', '#c0ae76', '#e6d7a4']
export const GREEN = ['#17231d', '#20332b', '#324a3a', '#556545', '#938f61', '#cfc08c', '#eddfb4']
export const BLUE = ['#142127', '#1b2f36', '#294248', '#48605b', '#8b9780', '#d2caa3', '#efe3c3']
export const GOLD = ['#77602f', '#98783f', '#b8944d', '#cfae62', '#dfc47c', '#ecd79a', '#f3e4b8']
export const BARK = ['#33241b', '#523a29', '#75583d', '#9c7f58', '#c4a87b', '#dcc59a']
export const RUST = '#7d4a31'

export const faded = (ramp, towards, t) => ramp.map((c) => mix(c, towards, t))

// --- leaves ----------------------------------------------------------------
//
// A leaf is drawn once, one unit long, and stamped thousands of times. Each is
// four fills: the leaf, its shaded half, its lit half and the bright tips, the
// last three all made of hatching that runs out along the veins.

const HALF_WIDTH = {
  oak: (t) => 0.2 * Math.sin(Math.PI * t ** 0.85) ** 0.8,
  ash: (t) => 0.175 * Math.sin(Math.PI * t ** 0.8) ** 0.9,
  laurel: (t) => 0.145 * Math.sin(Math.PI * t ** 0.78),
  acanthus: (t) => 0.3 * Math.sin(Math.PI * t ** 0.72) ** 0.85,
}
const LOBES = { oak: 4, ash: 3, laurel: 0, acanthus: 6 }

function stampLeaf(kind, seed) {
  const rng = rngFrom(seed)
  const w = HALF_WIDTH[kind], lobes = LOBES[kind]
  const bend = (rng() - 0.5) * 0.24
  // The midrib is not straight, and everything hangs off it.
  const at = (t, v) => [t, v + bend * Math.sin(Math.PI * t)]

  const outline = new Path2D()
  outline.moveTo(...at(0, 0))
  const side = (s, back) => {
    const n = lobes || 1
    const steps = Array.from({ length: n }, (_, i) => i)
    if (back) steps.reverse()
    for (const i of steps) {
      const a = 0.06 + (i / n) * 0.92, b = 0.06 + ((i + 1) / n) * 0.92
      if (!lobes) {
        if (!back) outline.bezierCurveTo(...at(0.3, s * w(0.4) * 1.5), ...at(0.68, s * w(0.5) * 1.15), ...at(1, 0))
        else outline.bezierCurveTo(...at(0.68, s * w(0.5) * 1.15), ...at(0.3, s * w(0.4) * 1.5), ...at(0, 0))
        continue
      }
      const reach = w((a + b) / 2) * (1.35 + rng() * 0.3)
      const tip = at(b + 0.03, s * reach)
      const from = at(a, s * w(a) * 0.55), to = at(Math.min(b, 0.985), s * w(b) * 0.55)
      if (!back) {
        outline.lineTo(...from)
        outline.bezierCurveTo(...at(a + 0.01, s * reach * 0.95), ...tip, ...to)
      } else {
        outline.lineTo(...to)
        outline.bezierCurveTo(...tip, ...at(a + 0.01, s * reach * 0.95), ...from)
      }
    }
  }
  side(-1, false)
  outline.lineTo(...at(1, 0))
  side(1, true)
  outline.closePath()

  // Teeth from t on the rib out towards the edge, leaning forward as veins do.
  const teeth = (s, count, from, reachA, reachB, fat) => {
    const p = new Path2D()
    for (let i = 0; i < count; i++) {
      const t = lerp(from, 0.86, (i + rng() * 0.7) / count)
      const lean = 0.13 + rng() * 0.06
      const v0 = s * w(t) * reachA, v1 = s * w(Math.min(t + lean, 0.97)) * lerp(reachA, reachB, 0.75 + rng() * 0.35)
      p.moveTo(...at(t, v0))
      p.lineTo(...at(t + lean, v1))
      p.lineTo(...at(t + fat, v0))
      p.closePath()
    }
    return p
  }
  const rib = new Path2D()
  rib.moveTo(...at(0, -0.012))
  for (let i = 1; i <= 6; i++) rib.lineTo(...at(i / 6 * 0.95, -0.012 * (1 - i / 6)))
  for (let i = 6; i >= 0; i--) rib.lineTo(...at(i / 6 * 0.95, 0.014 * (1 - i / 6)))
  rib.closePath()

  return {
    outline,
    shade: teeth(1, 9, 0.02, 0.02, 0.75, 0.09),
    lit: teeth(-1, 11, 0.08, 0.04, 1.02, 0.085),
    tips: teeth(-1, 8, 0.2, 0.42, 1.12, 0.06),
    rib,
  }
}

let stamps = null
function stampFor(kind, rng) {
  stamps ??= Object.fromEntries(Object.keys(HALF_WIDTH).map((k, j) =>
    [k, Array.from({ length: 7 }, (_, i) => stampLeaf(k, 100 * j + i + 1))]))
  return stamps[kind][Math.floor(rng() * 7)]
}

/** One leaf from its stalk at x, y. `tone` is how far up the ramp it sits. */
export function leaf(ctx, rng, kind, x, y, angle, length, ramp, tone, squash = 1) {
  const s = stampFor(kind, rng)
  const top = ramp.length - 1
  const c = (k) => ramp[clamp(Math.round(k), 0, top)]
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  // The lit half is the one that faces up, whichever way the leaf points.
  ctx.scale(length, length * squash * (Math.cos(angle) < 0 ? -1 : 1))
  ctx.lineWidth = 0.024
  ctx.strokeStyle = ramp[0]
  ctx.stroke(s.outline)
  ctx.fillStyle = ramp[clamp(Math.round(tone + 0.4), 1, top)]
  ctx.fill(s.outline)
  ctx.fillStyle = c(tone - 1)
  ctx.fill(s.shade)
  if (tone > 0.3) {
    ctx.fillStyle = c(tone + 1.8)
    ctx.fill(s.lit)
  }
  if (tone > 0.9) {
    ctx.fillStyle = c(tone + 3.1)
    ctx.fill(s.tips)
    ctx.fillStyle = c(tone + 2)
    ctx.fill(s.rib)
  }
  ctx.restore()
}

/** A spray of leaves from one point, which is how every tree here is built. */
export function rosette(ctx, rng, kind, x, y, r, ramp, tone, facing = -Math.PI / 2, spread = Math.PI * 2, count = 9) {
  const tilt = rng() * Math.PI
  const all = Array.from({ length: count }, (_, i) => {
    const a = facing + spread * ((i + 0.5 + (rng() - 0.5) * 0.7) / count - 0.5)
    const foreshortened = 1 - 0.38 * Math.abs(Math.sin(a - tilt))
    return { a, l: r * foreshortened * (0.82 + rng() * 0.3) }
  })
  // Hanging ones first, so those catching the light lie on top.
  ctx.beginPath()
  ctx.arc(x, y, r * 0.09, 0, 7)
  ctx.fillStyle = ramp[0]
  ctx.fill()
  all.sort((p, q) => Math.sin(q.a) - Math.sin(p.a))
  for (const { a, l } of all) {
    leaf(ctx, rng, kind, x + Math.cos(a) * r * 0.05, y + Math.sin(a) * r * 0.05, a, l, ramp,
      tone - Math.sin(a) * 0.55 + (rng() - 0.5) * 1.1, 0.85 + rng() * 0.35)
  }
}

/**
 * A bough: dark leaves round the outside and lit ones in front of them.
 *
 * Trees are painted a bough at a time, each over the last, so the dark rim of
 * one stands against the light of the one behind it.
 */
export function bough(cartoon, rng, { x, y, rx, ry, kind, size, ramp, light = 0, density = 1, solid = 0.75 }) {
  if (solid) {
    const lumps = Array.from({ length: 14 }, () => 0.84 + rng() * 0.3)
    cartoon.add(x - rx, x + rx, (ctx) => {
      ctx.beginPath()
      lumps.forEach((l, i) => {
        const a = (i / 14) * Math.PI * 2
        ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * solid * l, y + Math.sin(a) * ry * solid * l)
      })
      ctx.closePath()
      ctx.fillStyle = ramp[0]
      ctx.fill()
    })
  }
  const count = Math.max(4, Math.round((rx * ry * 5.2 * density) / (size * size)))
  const turn = rng() * 6
  const sprays = Array.from({ length: count }, (_, k) => {
    const r = Math.sqrt((k + 0.5) / count), a = turn + k * 2.39996
    return { r, a, x: x + Math.cos(a) * r * rx + (rng() - 0.5) * size * 0.4, y: y + Math.sin(a) * r * ry + (rng() - 0.5) * size * 0.4 }
  }).sort((p, q) => q.r - p.r + (rng() - 0.5) * 0.35)

  for (const s of sprays) {
    const up = -Math.sin(s.a) * s.r
    const tone = clamp(2.5 - s.r * 3 + up * 0.9 + (rng() ** 2 - 0.2) * 3.6 + light, 0, 4)
    const edge = s.r > 0.7
    const r = size * (0.85 + rng() * 0.35)
    cartoon.add(s.x - r * 1.2, s.x + r * 1.2, (ctx, own) => rosette(
      ctx, own, kind, s.x, s.y, r, ramp, tone,
      edge ? s.a + 0.15 : -Math.PI / 2, edge ? Math.PI * 1.25 : Math.PI * 2, edge ? 7 : 10,
    ))
  }
}

// --- wood ------------------------------------------------------------------

/** A tapering limb with light down one side and bark hatched along it. */
export function limb(ctx, rng, pts, w0, w1, ramp = BARK, { rust = 0, patches = 0 } = {}) {
  const length = pts.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)
  const line = along(pts, Math.max(6, Math.round(length / 9)))
  const phase = rng() * 6
  const wobble = line.map((_, i) => 1 + Math.sin(i * 0.55 + phase) * 0.05 + (rng() - 0.5) * 0.04)
  const half = (i) => (lerp(w0, w1, line[i].t ** 0.8) / 2) * wobble[i]
  // v runs -1 to 1 across the limb; -1 is the side the light is on.
  const at = (i, v) => {
    const p = line[i], s = p.ty < 0 || (p.ty === 0 && p.tx > 0) ? 1 : -1
    return [p.x - p.ty * -s * half(i) * -v, p.y + p.tx * -s * half(i) * -v]
  }
  const band = (a, b, fill) => {
    ctx.beginPath()
    line.forEach((_, i) => ctx[i ? 'lineTo' : 'moveTo'](...at(i, a)))
    for (let i = line.length - 1; i >= 0; i--) ctx.lineTo(...at(i, b))
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  band(-1.06, 1.06, ramp[0])
  band(-0.94, 0.94, ramp[2])
  if (Math.max(w0, w1) < 3.5) return
  band(0.35, 0.96, ramp[1])
  band(-0.9, -0.3, ramp[3])
  const count = Math.round(length * Math.max(w0, w1) / 26)
  const strokes = (v, spread, fill, n, fat = 1) => hatch(ctx, rng, n, fill, () => {
    const i = Math.floor(rng() * line.length)
    const [x, y] = at(i, v + (rng() - 0.5) * spread)
    return [x, y, Math.atan2(line[i].ty, line[i].tx) + (rng() - 0.5) * 0.22, (7 + rng() * 14) * fat, 0.9 + rng() * 1.1]
  })
  strokes(-0.3, 0.45, ramp[2], count)
  strokes(-0.25, 0.4, ramp[3], count)
  strokes(0.35, 0.45, ramp[1], count)
  strokes(0.42, 0.45, ramp[2], count)
  strokes(-0.65, 0.4, ramp[4], count)
  strokes(0.82, 0.25, ramp[0], count)
  if (rust) strokes(0.15, 1.3, RUST, Math.round(count * rust * 0.45), 1.5)
  // Bark that has flaked: long soft-edged islands, a shade off what is round them.
  for (let k = 0; k < patches; k++) {
    const i = Math.floor(rng() * line.length), v = (rng() - 0.55) * 1.2
    const [x, y] = at(i, v)
    const r = half(i) * (0.12 + rng() * 0.16), a = Math.atan2(line[i].ty, line[i].tx)
    const island = Array.from({ length: 8 }, (_, j) => {
      const t = (j / 8) * Math.PI * 2
      const l = Math.cos(t) * r * (1.7 + rng() * 1.1), m = Math.sin(t) * r * (0.7 + rng() * 0.6)
      return [x + l * Math.cos(a) - m * Math.sin(a), y + l * Math.sin(a) + m * Math.cos(a)]
    })
    const under = v < -0.2 ? 3 : v < 0.35 ? 2 : 1
    shape(ctx, island, ramp[under + (rng() < 0.65 ? 1 : -1)])
    hatch(ctx, rng, 5, ramp[under], () => [
      x + (rng() - 0.5) * r * 2, y + (rng() - 0.5) * r * 3, a, r * (1.5 + rng() * 2), 1.3])
  }
}

/** Add a limb to the drawing. */
export function addLimb(cartoon, pts, w0, w1, ramp, options) {
  const xs = pts.map((p) => p[0]), m = Math.max(w0, w1) + 12
  cartoon.add(Math.min(...xs) - m, Math.max(...xs) + m, (ctx, rng) => limb(ctx, rng, pts, w0, w1, ramp, options))
}
