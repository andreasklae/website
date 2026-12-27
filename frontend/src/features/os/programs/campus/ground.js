// The grass, the paths, the square in the middle, the pond and the railway.
import { dither, noise } from './color.js'

/** Where the paths meet, and where the pond lies, in the measure of the world. */
export const SQUARE = [161, 169]
export const POND = [181, 343]
/** The near track, and how far the platform reaches. */
export const TRACK = 350

const GRASS = ['#a9b455', '#9aa94e', '#8b9c49']
const FLAGS = ['#ecd9b0', '#e4cfa4', '#dcc497']
const WATER = ['#7fb8b4', '#5f9ea6', '#4a8595']

// Each path runs along x or along y: [along, where, from, to, half as wide].
const PATHS = [
  ['x', 169, -60, 334, 8], ['y', 161, -40, 304, 8], ['y', 77, 108, 169, 9],
  ['x', 268, 120, 161, 6], ['y', 248, 136, 169, 6], ['y', 288, 169, 420, 6], ['x', 300, 270, 288, 5], ['x', 176, 8, 60, 6],
]

/** How far inside the nearest path or square a point is; below zero is grass. */
function paved(x, y) {
  let d = 34 - Math.hypot(x - SQUARE[0], y - SQUARE[1])
  for (const [along, where, from, to, half] of PATHS) {
    const [a, b] = along === 'x' ? [x, y] : [y, x]
    if (a >= from && a <= to) d = Math.max(d, half - Math.abs(b - where))
  }
  return d
}

const pondAt = (x, y) => {
  const [dx, dy] = [x - POND[0], y - POND[1]]
  return 1 - Math.hypot((dx - dy) / 38, (dx + dy) / 58) + Math.sin(dx * 0.17) * 0.05 + Math.cos(dy * 0.13) * 0.05
}

const grass = (x, y, sx, sy) => {
  const wide = noise(Math.floor(x / 26), Math.floor(y / 26)) * 0.5 + 0.5 * Math.sin(x * 0.031 + Math.sin(y * 0.027) * 2) + 0.28
  const n = noise(sx, sy)
  if (n > 0.985) return '#c9cc6c'
  if (n < 0.012) return '#788a41'
  return GRASS[dither(sx, sy, wide) ? (dither(sx, sy, wide - 0.7) ? 0 : 1) : 2]
}

function flags(x, y, d) {
  if (d < 1.1) return '#b99b72'
  const r = Math.hypot(x - SQUARE[0], y - SQUARE[1])
  if (r < 34) {
    if (r > 30) return '#c9a77c'
    if (r > 14 && r < 16) return '#c9a77c'
    const spoke = Math.floor((Math.atan2(y - SQUARE[1], x - SQUARE[0]) / Math.PI + 1) * 8)
    return FLAGS[spoke % 2 ? 1 : 0]
  }
  const [a, b] = [Math.floor(x / 5), Math.floor(y / 5)]
  if (Math.floor(x) % 5 === 0 && Math.floor(y) % 5 === 0) return '#cdb286'
  return FLAGS[Math.floor(noise(a, b) * 3)]
}

function railway(x, y, sx, sy) {
  const off = x - TRACK
  const across = Math.abs(((off + 40) % 26) - 6)
  if (off > 60) return null
  if (across < 5 && Math.abs(across - 4) < 0.8) return '#d9d2cf'
  if (across < 7 && Math.floor(y / 3) % 2) return '#6d4c42'
  return ['#a08c80', '#93806f', '#b09c8c'][Math.floor(noise(sx, sy) * 3)]
}

export function groundAt(x, y, sx, sy, pond) {
  if (x > TRACK - 8) {
    const r = railway(x, y, sx, sy)
    if (r) return r
  }
  const d = paved(x, y)
  if (d > 0) return flags(x, y, d)
  const deep = pond ? pondAt(x, y) : -9
  // A jetty, to sit on the end of.
  if (deep > -2 && y > 303 && y < 336 && Math.abs(x - 161) < 5) return Math.floor(y) % 4 === 0 || Math.abs(x - 161) > 4.2 ? '#8a5a3c' : '#c08a58'
  if (deep > 0) {
    if (deep < 0.05) return '#3d6f7c'
    // The sky lies on the water, in broken lines.
    if (noise(Math.floor(sx / 7), sy) > 0.9 && sy % 3 === 0) return '#d3e6cf'
    return WATER[dither(sx, sy, 0.95 - deep * 0.9) ? (dither(sx, sy, 0.5 - deep) ? 0 : 1) : 2]
  }
  if (deep > -0.09) return '#cdb383'
  return grass(x, y, sx, sy)
}
