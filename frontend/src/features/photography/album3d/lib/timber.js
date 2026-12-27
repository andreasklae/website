// Old oak, as three pictures: its colour, its relief and its polish.
//
// The figure is what a saw finds in a tree: growth rings cut at a shallow
// angle, so that they run nearly straight and now and then close into the long
// arches joiners call cathedrals. That comes from bending the ring count, not
// from drawing lines. Then pores, which are what makes it oak; then a century
// of use, which is a finish rubbed thin in places, scratches and dents.
//
// Plain arrays and no canvas, so it runs in a worker and in a test. It wraps in
// both directions. Grain runs along the width.

import { seeded } from './material.js'

/** Smooth noise that wraps, `px` by `py` bumps to the tile, read a row at a time. */
class Noise {
  constructor(rnd, px, py, w, h) {
    Object.assign(this, { px, py, h })
    this.grid = Float32Array.from({ length: px * py }, () => rnd() * 2 - 1)
    this.line = new Float32Array(px + 1)
    this.out = new Float32Array(w)
    this.cell = new Uint16Array(w)
    this.part = new Float32Array(w)
    for (let x = 0; x < w; x++) {
      const u = (x / w) * px
      const i = Math.floor(u)
      const f = u - i
      this.cell[x] = i
      this.part[x] = f * f * (3 - 2 * f)
    }
  }

  row(y) {
    const { px, py, grid, line, out, cell, part } = this
    const v = (y / this.h) * py
    const j = Math.floor(v)
    const f = v - j
    const t = f * f * (3 - 2 * f)
    const a = j * px
    const b = ((j + 1) % py) * px
    for (let i = 0; i < px; i++) line[i] = grid[a + i] + (grid[b + i] - grid[a + i]) * t
    line[px] = line[0]
    for (let x = 0; x < out.length; x++) {
      const i = cell[x]
      out[x] = line[i] + (line[i + 1] - line[i]) * part[x]
    }
    return out
  }
}

/** Rings across one tile. Whole, so that the last meets the first. */
const RINGS = 44

/** Its summer wood, its winter wood, and the pores. */
const STAINED = { pale: [146, 98, 56], deep: [74, 43, 22], pore: [38, 22, 12] }

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function timber(w, h, seed = 11, { pale: PALE, deep: DEEP, pore: PORE } = STAINED) {
  const rnd = seeded(seed)
  const noise = (px, py) => new Noise(rnd, px, py, w, h)
  const bend = noise(2, 4)
  const sway = noise(5, 9)
  const waver = noise(14, 22)
  const fibre = noise(Math.max(8, w >> 6), h >> 1)
  const pores = noise(w >> 4, h - (h >> 2))
  const streaks = noise(6, h >> 2)
  const long = noise(3, h >> 3)
  const rubbed = noise(4, 5)
  const patches = noise(9, 7)

  // What has happened to it since: added to the height, and to how pale it is.
  const scar = new Float32Array(w * h)
  const pale = new Float32Array(w * h)
  const mark = (x, y, depth, light) => {
    const i = (((y | 0) % h + h) % h) * w + (((x | 0) % w + w) % w)
    scar[i] += depth
    pale[i] += light
  }
  const scale = w / 2048
  for (let i = 0; i < 46; i++) {
    let x = rnd() * w
    let y = rnd() * h
    const len = (30 + rnd() ** 3 * 520) * scale
    const slope = (rnd() - 0.5) * (rnd() < 0.3 ? 1.6 : 0.24)
    const curve = (rnd() - 0.5) * 0.0012 / scale
    const depth = 0.25 + rnd() * 0.5
    const light = rnd() < 0.6 ? 0.18 + rnd() * 0.2 : -0.16
    for (let k = 0; k < len; k++) {
      const fade = Math.sin((k / len) * Math.PI)
      mark(x, y, -depth * fade, light * fade)
      if (w > 1024) mark(x, y + 1, -depth * fade * 0.6, light * fade * 0.6)
      x += 1
      y += slope + curve * k
    }
  }
  for (let i = 0; i < 34; i++) {
    const cx = rnd() * w
    const cy = rnd() * h
    const r = (3 + rnd() * 9) * scale + 1
    const deep = 0.35 + rnd() * 0.7
    for (let y = -r * 2; y <= r * 2; y++) {
      for (let x = -r * 2; x <= r * 2; x++) {
        const d = Math.exp(-(x * x + y * y) / (r * r))
        mark(cx + x, cy + y, -deep * d, -0.1 * d)
      }
    }
  }

  // Knots: the rings are pushed aside by them, and close up round them.
  const knots = Array.from({ length: 2 }, () => ({
    x: rnd(), y: rnd(), r: 0.012 + rnd() * 0.012,
  }))
  // No two summers are alike.
  const years = Float32Array.from({ length: RINGS }, () => 0.25 + rnd() * 1.05)
  const wrap = (d) => d - Math.round(d)

  const colour = new Uint8ClampedArray(w * h * 4)
  const height = new Float32Array(w * h)
  const rough = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) {
    const v = y / h
    const rows = [bend, sway, waver, fibre, pores, long, rubbed, patches, streaks].map((n) => n.row(y))
    const near = knots.filter((k) => Math.abs(wrap(v - k.y)) < 0.2)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      let ring = v * RINGS + rows[0][x] * 6.5 + rows[1][x] * 1.5 + rows[2][x] * 0.22
      let knot = 0
      for (const k of near) {
        // The tile is twice as wide as it is tall.
        const dx = wrap(x / w - k.x) * 2 * 0.62
        const dy = wrap(v - k.y)
        const d = Math.sqrt(dx * dx + dy * dy)
        const pull = Math.exp(-d / (k.r * 3.2))
        ring += pull * 5.5 * Math.sign(dy || 1) * smooth(0, k.r * 2, Math.abs(dy) + d * 0.2)
        knot = Math.max(knot, 1 - smooth(k.r * 0.55, k.r * 1.25, d))
      }
      const f = ring - Math.floor(ring)
      // Darkening slowly through the summer, and stopping short at the winter.
      const year = years[((Math.floor(ring) % RINGS) + RINGS) % RINGS]
      const late = f * f * (1 - smooth(0.8, 1, f)) * year * 1.5
      // Spring wood is where the pores are.
      const open = smooth(0.25, 0.75, rows[4][x]) * (1 - smooth(0.1, 0.75, f) * 0.85) * (1 - knot)
      const use = rows[6][x] * 0.6 + rows[7][x] * 0.4
      const worn = smooth(0.05, 0.6, use)

      let dark = 0.36 + late * 0.42 + rows[3][x] * 0.1 + rows[5][x] * 0.11 + rows[8][x] * 0.09 - worn * 0.15 - pale[i] + knot * 0.5
      dark = Math.min(1.12, Math.max(0, dark))
      const o = i * 4
      for (let k = 0; k < 3; k++) {
        const c = PALE[k] + (DEEP[k] - PALE[k]) * dark
        colour[o + k] = c + (PORE[k] - c) * open * 0.3
      }
      colour[o + 3] = 255
      height[i] = rows[3][x] * 0.2 - open * 0.34 + late * 0.2 + scar[i]
      // Waxed where hands have been, dry where they have not, and open in the pores.
      const r = 0.55 - worn * 0.17 + open * 0.25 + rows[3][x] * 0.05 - late * 0.05 - scar[i] * 0.12
      rough[o] = rough[o + 1] = rough[o + 2] = r * 255
      rough[o + 3] = 255
    }
  }

  const normal = new Uint8ClampedArray(w * h * 4)
  const lift = 0.85
  for (let y = 0; y < h; y++) {
    const up = ((y + 1) % h) * w
    const down = ((y + h - 1) % h) * w
    for (let x = 0; x < w; x++) {
      const nx = (height[y * w + ((x + w - 1) % w)] - height[y * w + ((x + 1) % w)]) * lift
      const ny = (height[down + x] - height[up + x]) * lift
      const l = 127.5 / Math.sqrt(nx * nx + ny * ny + 1)
      const o = (y * w + x) * 4
      normal[o] = nx * l + 127.5
      normal[o + 1] = ny * l + 127.5
      normal[o + 2] = l + 127.5
      normal[o + 3] = 255
    }
  }
  return { w, h, colour, normal, rough }
}
