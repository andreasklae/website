// Pale oak parquet in herringbone, as three pictures: colour, relief, polish.
//
// Every block is sawn out of the same light oak, each from a place of its own,
// so the grain runs along it and stops at its edges, as it does in a floor.
//
// Plain arrays and no canvas, like timber.js, so that it runs in a worker. It
// wraps: a block cut by one edge of the tile goes on at the other.

import { herringbone } from './herringbone.js'
import { seeded } from './material.js'
import { timber } from './timber.js'

/**
 * Blocks across a tile and widths down it: whole numbers, or it would not wrap.
 * On three metres of floor they come to 42 by 8.5 cm.
 */
export const PERIODS = { x: 5, y: 25 }

const PALE_OAK = { pale: [226, 196, 153], deep: [176, 134, 88], pore: [132, 96, 60] }

const mod = (a, n) => ((a % n) + n) % n

/** A tile `w` square. The relief and the polish come at half that, which is plenty. */
export function parquet(w) {
  const wood = timber(w >> 1, w >> 2, 23, PALE_OAK)
  const size = { w: wood.w, h: wood.h }
  const colour = new Uint8ClampedArray(w * w * 4)
  const half = w >> 1
  const normal = new Uint8ClampedArray(half * half * 4)
  const rough = new Uint8ClampedArray(half * half * 4)
  const plankL = w / PERIODS.x / Math.SQRT2
  const plankW = w / PERIODS.y / Math.SQRT2
  // The joint: a hair of shadow, and edges very slightly eased.
  const joint = Math.max(0.8, w / 1300)
  const eased = joint * 2.2

  for (const { points } of herringbone({ width: w, height: w, plankL, plankW })) {
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    const [x0, x1] = [Math.max(0, Math.floor(Math.min(...xs))), Math.min(w - 1, Math.ceil(Math.max(...xs)))]
    const [y0, y1] = [Math.max(0, Math.floor(Math.min(...ys))), Math.min(w - 1, Math.ceil(Math.max(...ys)))]
    if (x0 > x1 || y0 > y1) continue

    const [p0, p1, , p3] = points
    let [ax, ay, bx, by] = [p1[0] - p0[0], p1[1] - p0[1], p3[0] - p0[0], p3[1] - p0[1]]
    if (Math.hypot(ax, ay) < Math.hypot(bx, by)) [ax, ay, bx, by] = [bx, by, ax, ay]
    ax /= plankL; ay /= plankL; bx /= plankW; by /= plankW

    // By where it lies on the tile, so that both halves of a cut block agree.
    const mid = [(xs[0] + xs[2]) / 2, (ys[0] + ys[2]) / 2].map((v) => Math.round(mod(v + 0.137, w)) % w)
    const rnd = seeded(1 + mid[0] * 7919 + mid[1] * 104729)
    const [u, v] = [Math.floor(rnd() * size.w), Math.floor(rnd() * size.h)]
    const flip = rnd() < 0.5 ? -1 : 1
    const tone = 0.93 + rnd() * 0.13
    const warm = (rnd() - 0.5) * 0.05
    const gain = [tone * (1 + warm * 0.4), tone, tone * (1 - warm)]
    const dull = (rnd() - 0.5) * 18

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - p0[0]
        const dy = y + 0.5 - p0[1]
        const a = dx * ax + dy * ay
        const b = dx * bx + dy * by
        // A pixel right on a joint belongs to one of the two, rounding or no.
        if (a < -1e-6 || b < -1e-6 || a > plankL + 1e-6 || b > plankW + 1e-6) continue
        const from = (mod(v + flip * Math.floor(b), size.h) * size.w + mod(u + flip * Math.floor(a), size.w)) * 4
        const edge = Math.min(a, b, plankL - a, plankW - b)
        const open = edge < joint ? 0.5 + 0.32 * (edge / joint) : 1
        const o = (y * w + x) * 4
        for (let k = 0; k < 3; k++) colour[o + k] = wood.colour[from + k] * gain[k] * open
        colour[o + 3] = 255
        if (x & 1 || y & 1) continue
        // The wood's own relief, turned the way the block lies.
        let nx = (wood.normal[from] - 127.5) * flip * 0.7
        let ny = (wood.normal[from + 1] - 127.5) * flip * 0.7
        if (edge < eased) {
          const slope = 34 * (1 - edge / eased)
          if (edge === a) nx -= slope
          else if (edge === b) ny -= slope
          else if (edge === plankL - a) nx += slope
          else ny += slope
        }
        const n = ((y >> 1) * half + (x >> 1)) * 4
        normal[n] = 127.5 + nx * ax + ny * bx
        normal[n + 1] = 127.5 + nx * ay + ny * by
        normal[n + 2] = 252
        normal[n + 3] = 255
        rough[n] = rough[n + 1] = rough[n + 2] = Math.min(255, wood.rough[from] * 0.92 + dull + (open < 1 ? 60 : 0))
        rough[n + 3] = 255
      }
    }
  }
  return { w, h: w, colour, normal, rough, relief: { w: half, h: half } }
}
