/**
 * Procedural cloth and paper.
 *
 * Everything here is seeded rather than using Math.random: faces are repainted
 * when their photographs arrive and when the language changes, and unseeded
 * noise would reshuffle the grain underneath you each time.
 */

import { herringbone } from './herringbone.js'

/** Small, fast, deterministic PRNG (mulberry32). */
export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const seedFrom = (text) => {
  let h = 2166136261
  for (let i = 0; i < String(text).length; i++) {
    h ^= String(text).charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const parse = (hex) => {
  const n = parseInt(String(hex).replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Moves a hex colour toward black (positive) or white (negative). */
export function shade(hex, amount) {
  const c = parse(hex).map((v) =>
    Math.max(0, Math.min(255, Math.round(amount >= 0 ? v * (1 - amount) : v + (255 - v) * -amount)))
  )
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}

/**
 * Bookbinding cloth, as COLOUR: thread that took the dye unevenly, a few slubs,
 * broad mottling, and a little wear at the very edge.
 *
 * The weave itself is not here. Drawn as lines it reads as tartan close to and
 * shimmers from across the room; it is relief, and `paintWeave` makes that.
 */
export function paintCloth(ctx, w, h, colour, seed = 1) {
  const rnd = seeded(seed)

  ctx.fillStyle = colour
  ctx.fillRect(0, 0, w, h)

  // Thread, along and across: short lengths, each only just its own shade.
  ctx.save()
  for (let i = 0; i < (w * h) / 420; i++) {
    const long = 6 + rnd() * 34
    const down = rnd() > 0.5
    ctx.globalAlpha = 0.012 + rnd() * 0.034
    ctx.fillStyle = rnd() > 0.5 ? '#ffffff' : '#000000'
    ctx.fillRect(rnd() * w - 10, rnd() * h - 10, down ? 1 : long, down ? long : 1)
  }
  // Slubs, where a thread bunched.
  for (let i = 0; i < (w * h) / 26000; i++) {
    const long = 5 + rnd() * 12
    const down = rnd() > 0.5
    ctx.globalAlpha = 0.05 + rnd() * 0.05
    ctx.fillStyle = rnd() > 0.4 ? '#ffffff' : '#000000'
    ctx.fillRect(rnd() * w, rnd() * h, down ? 1.6 : long, down ? long : 1.6)
  }
  ctx.restore()

  // Broad mottling, so the colour is never perfectly flat.
  ctx.save()
  for (let i = 0; i < 14; i++) {
    const r = (0.15 + rnd() * 0.35) * Math.max(w, h)
    const x = rnd() * w
    const y = rnd() * h
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    const dark = rnd() > 0.5
    g.addColorStop(0, dark ? 'rgba(0,0,0,0.055)' : 'rgba(255,255,255,0.035)')
    g.addColorStop(1, dark ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()

  // Wear: only the last few threads, and not evenly along them.
  ctx.save()
  const size = Math.max(w, h)
  for (let i = 0; i < 60; i++) {
    const along = rnd()
    const edge = Math.floor(rnd() * 4)
    const x = edge === 0 ? 0 : edge === 1 ? w : along * w
    const y = edge === 2 ? 0 : edge === 3 ? h : along * h
    const r = size * (0.006 + rnd() * 0.014)
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(255,244,225,0.04)')
    g.addColorStop(1, 'rgba(255,244,225,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  ctx.restore()
}

/**
 * Plain weave, as height: each thread rises over one neighbour and dives under
 * the next, and no two are quite the same thickness. Only for `normalFromCanvas`.
 */
export function paintWeave(ctx, w, h, seed = 1, threads = 32) {
  const rnd = seeded(seed)
  const image = ctx.createImageData(w, h)
  const warp = Array.from({ length: threads }, () => 0.82 + rnd() * 0.36)
  const weft = Array.from({ length: threads }, () => 0.82 + rnd() * 0.36)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = (x / w) * threads
      const v = (y / h) * threads
      const i = Math.floor(u)
      const j = Math.floor(v)
      const over = (i + j) % 2 === 0
      const across = Math.sin((u - i) * Math.PI)
      const along = Math.sin((v - j) * Math.PI)
      const height = over
        ? Math.pow(across, 0.7) * (0.55 + 0.45 * along) * warp[i]
        : Math.pow(along, 0.7) * (0.55 + 0.45 * across) * weft[j]
      const o = (y * w + x) * 4
      image.data[o] = image.data[o + 1] = image.data[o + 2] = Math.min(255, height * 200)
      image.data[o + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

/**
 * Album paper: laid fibres, a warm uneven tone, and a little foxing. Flat
 * cream reads as plastic; what makes paper look like paper is that no two
 * square inches of it are the same.
 */
export function paintPaper(ctx, w, h, base, seed = 1) {
  const rnd = seeded(seed)

  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)

  // Uneven tone across the sheet.
  ctx.save()
  for (let i = 0; i < 22; i++) {
    const r = (0.15 + rnd() * 0.4) * Math.max(w, h)
    const cx = rnd() * w
    const cy = rnd() * h
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, rnd() > 0.5 ? 'rgba(120,100,70,0.035)' : 'rgba(255,255,255,0.05)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()

  // Laid lines: the faint ribbing of the mould paper was made on.
  ctx.save()
  ctx.globalAlpha = 0.022
  ctx.fillStyle = '#6b5f4a'
  for (let y = 0; y < h; y += 9) ctx.fillRect(0, y, w, 1)
  ctx.restore()

  // Fibres: short pale and dark hairs pressed into the sheet.
  ctx.save()
  for (let i = 0; i < (w * h) / 900; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const len = 2 + rnd() * 9
    const angle = rnd() * Math.PI
    ctx.globalAlpha = 0.03 + rnd() * 0.05
    ctx.strokeStyle = rnd() > 0.42 ? '#8d8064' : '#ffffff'
    ctx.lineWidth = rnd() > 0.8 ? 1.4 : 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
    ctx.stroke()
  }
  ctx.restore()

  // Foxing: the odd faint age spot.
  ctx.save()
  for (let i = 0; i < 14; i++) {
    const r = 2 + rnd() * 9
    const cx = rnd() * w
    const cy = rnd() * h
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, 'rgba(150,120,78,0.07)')
    g.addColorStop(1, 'rgba(150,120,78,0)')
    ctx.fillStyle = g
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  }
  ctx.restore()
}

/**
 * Sawn timber: growth rings running the length of the board, darker latewood
 * bands, the odd knot, and a little wear where hands and books have been.
 */
export function paintWood(ctx, w, h, base, seed = 1) {
  const rnd = seeded(seed)

  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)

  // Growth rings, drifting as they run so the grain is never mechanical.
  const rings = Math.round(h / 7)
  for (let i = 0; i < rings; i++) {
    const y0 = rnd() * h
    const drift = (rnd() - 0.5) * h * 0.12
    const weight = 0.6 + rnd() * 2.6
    ctx.globalAlpha = 0.03 + rnd() * 0.07
    ctx.strokeStyle = rnd() > 0.35 ? '#3a2312' : '#c39a68'
    ctx.lineWidth = weight
    ctx.beginPath()
    ctx.moveTo(0, y0)
    // Two arcs give a plausible cathedral figure without any real cost.
    ctx.bezierCurveTo(w * 0.3, y0 + drift, w * 0.7, y0 - drift, w, y0 + drift * 0.4)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // Latewood: broader, darker bands between the rings.
  for (let i = 0; i < Math.round(h / 90); i++) {
    const y0 = rnd() * h
    const g = ctx.createLinearGradient(0, y0 - 14, 0, y0 + 14)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(0.5, 'rgba(58,35,18,0.13)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, y0 - 14, w, 28)
  }

  // A knot or two, with the grain sweeping around them.
  for (let i = 0; i < (rnd() > 0.5 ? 1 : 2); i++) {
    const cx = rnd() * w
    const cy = rnd() * h
    const r = 6 + rnd() * 14
    for (let k = 0; k < 7; k++) {
      ctx.globalAlpha = 0.1 - k * 0.012
      ctx.strokeStyle = '#3a2312'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.ellipse(cx, cy, r + k * 3.5, r * 0.6 + k * 2, rnd() * 0.4, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.globalAlpha = 0.22
    ctx.fillStyle = '#2c1a0d'
    ctx.beginPath()
    ctx.ellipse(cx, cy, r * 0.55, r * 0.34, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Wear: lighter where things have been slid across it.
  for (let i = 0; i < 10; i++) {
    const cx = rnd() * w
    const cy = rnd() * h
    const r = (0.08 + rnd() * 0.22) * Math.max(w, h)
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, rnd() > 0.5 ? 'rgba(255,240,215,0.05)' : 'rgba(0,0,0,0.05)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
}

/** Painted plaster: flat, with just enough unevenness to catch a lamp. */
export function paintPlaster(ctx, w, h, base, seed = 1) {
  const rnd = seeded(seed)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)

  for (let i = 0; i < 40; i++) {
    const cx = rnd() * w
    const cy = rnd() * h
    const r = (0.1 + rnd() * 0.35) * Math.max(w, h)
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.03)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }

  // Trowel sweeps: the shallow arcs left by the float, which are what a raking
  // lamp actually picks out on a plastered wall.
  ctx.save()
  for (let i = 0; i < 30; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const r = (0.1 + rnd() * 0.3) * Math.max(w, h)
    const a0 = rnd() * Math.PI * 2
    // Faint: at full strength these read as smudges wiped across the wall
    // rather than as the shallow relief a raking lamp picks out.
    ctx.globalAlpha = 0.018 + rnd() * 0.022
    ctx.strokeStyle = rnd() > 0.5 ? '#ffffff' : '#000000'
    ctx.lineWidth = 2 + rnd() * 5
    ctx.beginPath()
    ctx.arc(x, y, r * 0.6, a0, a0 + 0.5 + rnd() * 0.9)
    ctx.stroke()
  }
  ctx.restore()

  // The tooth of the surface itself. Strong enough here to survive being
  // turned into relief; as colour it is invisible at any sane distance.
  ctx.save()
  for (let i = 0; i < (w * h) / 90; i++) {
    ctx.globalAlpha = 0.05 + rnd() * 0.13
    ctx.fillStyle = rnd() > 0.5 ? '#ffffff' : '#000000'
    const s = rnd() > 0.9 ? 2 : 1
    ctx.fillRect(rnd() * w, rnd() * h, s, s)
  }
  ctx.restore()
  ctx.globalAlpha = 1
}

/**
 * Turns a painted colour map into a tangent-space normal map.
 *
 * This is what stops a surface reading as plastic. A flat colour map lit by a
 * point light gives every square millimetre of a board the same shading, so
 * the grain looks printed on rather than cut into it. Treating the painted
 * luminance as a height field and differencing it gives the grain, the pores
 * and the plaster's tooth real relief to catch the lamp with.
 *
 * Wrapped sampling, so a tiled texture's seams stay invisible.
 */
export function normalFromCanvas(source, strength = 1.4) {
  const w = source.width
  const h = source.height
  const src = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data

  const height = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    height[i] = (src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114) / 255
  }

  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')
  const img = ctx.createImageData(w, h)

  // Indexed by hand, row by row. This runs over a couple of million pixels
  // while the page is coming up, and a function call per sample was most of it.
  const { data } = img
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w
    const here = y * w
    const down = ((y + 1) % h) * w
    for (let x = 0; x < w; x++) {
      const l = x === 0 ? w - 1 : x - 1
      const r = x === w - 1 ? 0 : x + 1
      // Sobel, so a single noisy pixel does not become a spike.
      const a = height[up + l]
      const b = height[up + r]
      const c = height[down + l]
      const d = height[down + r]
      const nx = (a + 2 * height[here + l] + c - b - 2 * height[here + r] - d) * strength
      const ny = (a + 2 * height[up + x] + b - c - 2 * height[down + x] - d) * strength
      const k = 127.5 / Math.sqrt(nx * nx + ny * ny + 1)
      const i = (here + x) * 4
      data[i] = nx * k + 127.5
      data[i + 1] = ny * k + 127.5
      data[i + 2] = k + 127.5
      data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return out
}

/**
 * A roughness map from the same painted luminance.
 *
 * One roughness number over a whole board is the other half of the plastic
 * look: real timber is duller in the open pores and along the latewood than it
 * is on the polished flat, so the highlight breaks up across the grain instead
 * of sliding over it in one piece.
 */
export function roughnessFromCanvas(source, min = 0.52, max = 0.88) {
  const w = source.width
  const h = source.height
  const src = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h)
  const d = src.data
  for (let i = 0; i < w * h; i++) {
    const lum = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255
    // Dark grain is open grain: rougher. Pale, worn flat: smoother.
    const v = Math.round((max - (max - min) * lum) * 255)
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v
    d[i * 4 + 3] = 255
  }
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  out.getContext('2d').putImageData(src, 0, 0)
  return out
}

/**
 * Fine surface detail for timber, drawn on top of the figure: open pores,
 * the shallow scratches a board picks up, and the ridging left by a planer.
 * All of it is far too small to see as colour — it exists to be turned into
 * relief by `normalFromCanvas`.
 */
export function paintTimberDetail(ctx, w, h, seed = 1) {
  const rnd = seeded(seed)

  // Pores: short dashes lying along the grain.
  ctx.save()
  for (let i = 0; i < (w * h) / 700; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const len = 2 + rnd() * 12
    ctx.globalAlpha = 0.05 + rnd() * 0.11
    ctx.fillStyle = '#2a1a0d'
    ctx.fillRect(x, y, len, rnd() > 0.85 ? 2 : 1)
  }
  ctx.restore()

  // Planer chatter: very faint ridging across the board.
  ctx.save()
  ctx.globalAlpha = 0.03
  for (let y = 0; y < h; y += 3 + Math.round(rnd() * 3)) {
    ctx.fillStyle = rnd() > 0.5 ? '#ffffff' : '#000000'
    ctx.fillRect(0, y, w, 1)
  }
  ctx.restore()

  // Scratches: long, shallow, mostly along the grain but not all.
  ctx.save()
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const len = 20 + rnd() * w * 0.3
    const slope = (rnd() - 0.5) * 0.16
    ctx.globalAlpha = 0.04 + rnd() * 0.06
    ctx.strokeStyle = rnd() > 0.4 ? '#ffe9c8' : '#241408'
    ctx.lineWidth = rnd() > 0.8 ? 1.4 : 0.7
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len, y + len * slope)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * How many plank lengths and widths fit across one tile of the parquet
 * texture. Both must divide the canvas exactly or the tiling seams.
 */
export const HERRINGBONE_PERIODS = { x: 5, y: 25 }

/**
 * Herringbone parquet.
 *
 * The plank size is taken from the canvas rather than given, so the pattern
 * tiles: rotated to 45 degrees its lattice becomes axis-aligned, with a period
 * of sqrt(2)*L across and sqrt(2)*W down, and choosing L and W so those divide
 * the canvas exactly makes the wrap seamless. Planks that run off an edge have
 * an identical counterpart coming back on the other side, so clipping them is
 * all that is needed.
 */
export function paintHerringbone(ctx, w, h, colour, seed = 1) {
  const rnd = seeded(seed)

  // 5 plank-lengths across the tile and 25 widths down: blocks at 5:1, the
  // proportion an oak parquet floor is laid in. Coarse enough that the
  // chevrons read as parquet rather than as fine stripes once the tile is
  // spread over a few metres of floor.
  const plankL = w / HERRINGBONE_PERIODS.x / Math.SQRT2
  const plankW = h / HERRINGBONE_PERIODS.y / Math.SQRT2

  ctx.fillStyle = shade(colour, 0.45)
  ctx.fillRect(0, 0, w, h)

  const planks = herringbone({ width: w, height: h, plankW, plankL })

  for (const plank of planks) {
    const [p0, p1, , p3] = plank.points
    const e1 = [p1[0] - p0[0], p1[1] - p0[1]]
    const e2 = [p3[0] - p0[0], p3[1] - p0[1]]
    const l1 = Math.hypot(e1[0], e1[1])
    const l2 = Math.hypot(e2[0], e2[1])
    const [long, across] = l1 >= l2 ? [e1, e2] : [e2, e1]
    const L = Math.max(l1, l2)
    const W = Math.min(l1, l2)

    // Work in the plank's own frame, so the grain runs along it.
    ctx.save()
    ctx.transform(long[0] / L, long[1] / L, across[0] / W, across[1] / W, p0[0], p0[1])

    // No two blocks in a floor are cut from the same part of the tree.
    ctx.fillStyle = shade(colour, (rnd() - 0.5) * 0.3)
    ctx.fillRect(0, 0, L, W)

    ctx.beginPath()
    ctx.rect(0, 0, L, W)
    ctx.clip()

    for (let i = 0; i < 5; i++) {
      const y = rnd() * W
      ctx.globalAlpha = 0.05 + rnd() * 0.13
      ctx.strokeStyle = rnd() > 0.4 ? '#33200f' : '#d8ae77'
      ctx.lineWidth = 0.6 + rnd() * 1.4
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(L * 0.3, y + (rnd() - 0.5) * W * 0.4, L * 0.7, y + (rnd() - 0.5) * W * 0.4, L, y + (rnd() - 0.5) * W * 0.3)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    // The joint between blocks, which is what makes parquet read as parquet.
    ctx.strokeStyle = 'rgba(26,15,6,0.7)'
    ctx.lineWidth = Math.max(1, W * 0.07)
    ctx.strokeRect(0, 0, L, W)
    ctx.restore()
  }
}
