// A small world seen at an angle from above, two pixels across for each one down.
//
// x runs down to the right, y down to the left and z straight up. Everything drawn keeps its
// place in the world, pixel by pixel, so nothing has to be drawn in any order, the shadows
// fall where they should, and someone walking behind a house is hidden by it.

import { hex, noise, tint } from './color.js'

/** Which way the sun is, and what is left of a colour where it does not reach. */
const SUN = [-0.82, 0.5, 0.86]
const SHADE = [0.75, 0.66, 0.78]
const CAST = [0.64, 0.64, 0.8]
const EDGE = [0.5, 0.42, 0.5]

const TOP = 0
const LEFT = 1
const RIGHT = 2
const LEAF = 3
const GLOW = 4

const FIELD = 720
const OFF = 150

/** What a texture gives back: a colour, or a colour that shines by itself, or null for a hole. */
export const glow = (c) => ({ c })

export function newWorld(w, h) {
  const size = w * h
  const px = new Uint32Array(size)
  const depth = new Float32Array(size).fill(-1e9)
  const at = [new Float32Array(size), new Float32Array(size), new Float32Array(size)]
  const side = new Uint8Array(size)
  const id = new Uint8Array(size)
  // What stands on each piece of ground: from how high up, to how high. Eaves and crowns hang free.
  const tall = new Float32Array(FIELD * FIELD)
  const under = new Float32Array(FIELD * FIELD).fill(1e9)
  const ox = w / 2
  let [bx, by, who] = [0, 0, 0]

  const put = (sx, sy, x, y, z, face, c, bias = 0) => {
    if (c === null || sx < 0 || sy < 0 || sx >= w || sy >= h) return
    const i = sy * w + sx
    const d = x + y + z + bias
    if (d < depth[i]) return
    depth[i] = d
    at[0][i] = x; at[1][i] = y; at[2][i] = z
    side[i] = typeof c === 'object' ? GLOW : face
    px[i] = hex(typeof c === 'object' ? c.c : c)
    id[i] = who
  }
  const paint = (t, u, v) => (typeof t === 'function' ? t(u, v) : t)
  const raise = (x, y, z, from) => {
    const i = (Math.floor(y) + OFF) * FIELD + Math.floor(x) + OFF
    // A step at the foot of a wall is forgotten once there are eaves above it.
    if (from < under[i] || (tall[i] < 8 && from > 20)) under[i] = from
    if (z > tall[i]) tall[i] = z
  }

  /**
   * A flat or sloping sheet over a rectangle of ground: its height is a + b x + c y, counted from
   * the rectangle's own corner. `within` cuts it to another shape.
   */
  const sheet = (x0, y0, a, wide, deep, t, { b = 0, c = 0, within = null, face = TOP, bias = -0.6, from = Math.min(a, a + b * wide, a + c * deep) } = {}) => {
    const [X, Y] = [bx + x0, by + y0]
    const zs = [a, a + b * wide, a + c * deep, a + b * wide + c * deep]
    const left = Math.floor(ox + X - Y - deep) - 1
    const right = Math.ceil(ox + X + wide - Y) + 1
    const high = Math.floor((X + Y) / 2 - Math.max(...zs)) - 1
    const low = Math.ceil((X + Y + wide + deep) / 2 - Math.min(...zs)) + 1
    // A roof as steep as we look down on it is seen from behind, and only throws a shadow.
    for (let sy = Math.max(0, high); 1 - b - c > 0.02 && sy <= Math.min(h - 1, low); sy++) {
      for (let sx = Math.max(0, left); sx <= Math.min(w - 1, right); sx++) {
        const p = sx + 0.5 - ox - X + Y
        const s = 2 * (sy + 0.5 - (X + Y) / 2 + a + (b - c) * p / 2) / (1 - b - c)
        const [u, v] = [(s + p) / 2, (s - p) / 2]
        if (u < 0 || v < 0 || u > wide + 0.5 || v > deep + 0.5 || (within && !within(u, v))) continue
        put(sx, sy, X + u, Y + v, a + b * u + c * v, face, paint(t, Math.floor(u), Math.floor(v)), bias)
      }
    }
    for (let v = 0; v < deep; v++) for (let u = 0; u < wide; u++) if (!within || within(u, v)) raise(X + u, Y + v, a + b * u + c * v, from)
  }

  /** An upright wall towards the lower left, in the sun. Textures are read from its upper left corner. */
  const left = (x0, y0, z, wide, high, t) => {
    const [X, Y] = [bx + x0, by + y0]
    for (let u = 0; u < wide; u++) {
      const sx = ox + X + u - Y
      const foot = Math.floor((X + u + Y) / 2 - z)
      for (let v = 0; v < high; v++) put(sx, foot - high + v, X + u, Y, z + high - v, LEFT, paint(t, u, v))
    }
  }
  /** And one towards the lower right, away from it. */
  const right = (x0, y0, z, deep, high, t) => {
    const [X, Y] = [bx + x0, by + y0]
    for (let u = 0; u < deep; u++) {
      const y = Y + deep - 1 - u
      const sx = ox + X - y - 1
      const foot = Math.floor((X + y) / 2 - z)
      for (let v = 0; v < high; v++) put(sx, foot - high + v, X, y, z + high - v, RIGHT, paint(t, u, v))
    }
  }

  const world = {
    w, h, px, depth, id,

    /** Everything drawn inside `draw` belongs to this, and counts from here. */
    place(n, x, y, draw) { [bx, by, who] = [x, y, n]; draw(world); [bx, by, who] = [0, 0, 0] },
    sheet, left, right,

    ground(t) {
      for (let sy = 0; sy < h; sy++) {
        for (let sx = 0; sx < w; sx++) {
          const p = sx + 0.5 - ox
          const [x, y] = [sy + 0.5 + p / 2, sy + 0.5 - p / 2]
          put(sx, sy, x, y, 0, TOP, t(x, y, sx, sy), -1)
        }
      }
    },
    box(x, y, z, wide, deep, high, { l, r = l, t = l }) {
      left(x, y + deep, z, wide, high, l)
      right(x + wide, y, z, deep, high, r)
      sheet(x, y, z + high, wide, deep, t, { from: z })
    },
    /** A pitched roof with its ridge along x or y, and the wall that fills its end. */
    gable(x, y, z, wide, deep, rise, along, { l, r = l, end }) {
      if (along === 'x') {
        const k = rise / (deep / 2)
        sheet(x, y, z, wide, deep / 2, r, { c: k, face: TOP })
        sheet(x, y + deep / 2, z + rise, wide, deep / 2, l, { c: -k })
        if (end) right(x + wide - 1, y, z, deep, rise, (u, v) => (Math.abs(u + 0.5 - deep / 2) <= (v + 1) / k ? paint(end, u, v) : null))
      } else {
        const k = rise / (wide / 2)
        sheet(x, y, z, wide / 2, deep, l, { b: k })
        sheet(x + wide / 2, y, z + rise, wide / 2, deep, r, { b: -k, face: RIGHT })
        if (end) left(x, y + deep - 1, z, wide, rise, (u, v) => (Math.abs(u + 0.5 - wide / 2) <= (v + 1) / k ? paint(end, u, v) : null))
      }
    },
    /** Four slopes meeting in a point. */
    spire(x, y, z, wide, rise, { l, r }) {
      const k = rise / (wide / 2)
      sheet(x, y, z, wide, wide, l, { c: k, within: (u, v) => v <= u && v <= wide - u })
      sheet(x, y, z, wide, wide, l, { b: k, within: (u, v) => u <= v && u <= wide - v })
      sheet(x, y, z + rise * 2, wide, wide, l, { c: -k, from: z, within: (u, v) => v >= u && v >= wide - u })
      sheet(x, y, z + rise * 2, wide, wide, r, { b: -k, face: RIGHT, from: z, within: (u, v) => u >= v && u >= wide - v })
    },
    /** A round thing standing up. The texture is told how far round it has come, from -1 to 1. */
    tube(x, y, z, radius, high, t, lid) {
      const wide = Math.max(1, Math.round(radius * Math.SQRT2))
      const [X, Y] = [bx + x, by + y]
      for (let i = -wide; i < wide; i++) {
        const s = Math.sqrt(Math.max(0, wide * wide - (i + 0.5) ** 2))
        const foot = Math.floor((X + Y + s) / 2 - z)
        for (let v = 0; v < high; v++) put(Math.floor(ox + X - Y + i), foot - high + v, X + (s + i) / 2, Y + (s - i) / 2, z + high - v, i < wide * 0.35 ? LEFT : RIGHT, paint(t, (i + 0.5) / wide, v))
      }
      const within = (u, v) => (u - radius) ** 2 + (v - radius) ** 2 <= radius * radius
      sheet(x - radius, y - radius, z + high, radius * 2, radius * 2, lid ?? t, { within, from: z })
    },
    /** A round crown of leaves, in four colours from light to dark. */
    crown(x, y, z, radius, colours, squash = 1) {
      const [X, Y] = [bx + x, by + y]
      const mid = Math.round((X + Y) / 2 - z)
      const cx = Math.round(ox + X - Y)
      const ry = radius * squash
      for (let j = -Math.ceil(ry); j <= ry; j++) {
        for (let i = -Math.ceil(radius); i <= radius; i++) {
          const rough = noise(cx + i, mid + j)
          const far = (i / radius) ** 2 + (j / ry) ** 2
          if (far > 1.02 - rough * 0.22) continue
          const k = Math.sqrt(Math.max(0, 1 - far))
          const lit = -0.62 * i / radius - 0.6 * j / ry + 0.42 * k + (noise((cx + i) >> 1, (mid + j) >> 1) - 0.5) * 0.7
          const c = colours[lit > 0.62 ? 0 : lit > 0.16 ? 1 : lit > -0.38 ? 2 : 3]
          put(cx + i, mid + j, X + i / 2 + k * 3, Y - i / 2 + k * 3, z - j, LEAF, c, k * radius)
        }
      }
      for (let v = -radius * 0.7; v <= radius * 0.7; v++) for (let u = -radius * 0.7; u <= radius * 0.7; u++) if (u * u + v * v < radius * radius * 0.5) raise(X + u, Y + v, z + ry * 0.7, z - ry * 0.7)
    },
    /** A straight thin thing from one place to another: a cable, a pole, a branch. */
    wire([x0, y0, z0], [x1, y1, z1], c, sag = 0) {
      const n = Math.ceil(Math.max(Math.abs(x1 - x0) + Math.abs(y1 - y0), Math.abs(z1 - z0))) || 1
      for (let i = 0; i <= n; i++) {
        const k = i / n
        const [x, y, z] = [bx + x0 + (x1 - x0) * k, by + y0 + (y1 - y0) * k, z0 + (z1 - z0) * k - sag * 4 * k * (1 - k)]
        put(Math.floor(ox + x - y), Math.floor((x + y) / 2 - z), x, y, z, LEFT, c, 1.5)
      }
    },
    /** A little figure facing us, its feet at x, y. */
    figure(map, colours, x, y, z = 0) {
      const [X, Y] = [bx + x, by + y]
      figurePixels(map, ox + X - Y, (X + Y) / 2 - z, (sx, sy, letter, up) => put(sx, sy, X, Y, z + up, LEFT, colours[letter], 2))
      raise(X, Y, z + map.length * 0.7, z)
    },

    /** Light, shadow and outlines, once everything stands where it should. */
    finish() {
      const [ax, ay, az] = at
      const hidden = (i) => {
        const skip = side[i] === LEAF ? 13 : 1.6
        let [x, y, z] = [ax[i] + OFF + SUN[0] * skip, ay[i] + OFF + SUN[1] * skip + (side[i] === LEFT ? 0.8 : 0), az[i] + SUN[2] * skip]
        for (let n = 0; n < 110 && z < 100; n++) {
          const k = Math.floor(y) * FIELD + Math.floor(x)
          if (z < tall[k] - 0.8 && z > under[k]) return true
          x += SUN[0]; y += SUN[1]; z += SUN[2]
        }
        return false
      }
      const was = depth.slice()
      const gap = (i, j) => was[i] - was[j] > 9
      for (let i = 0; i < size; i++) {
        if (side[i] === GLOW) continue
        if (side[i] === RIGHT) px[i] = tint(px[i], SHADE)
        else if (hidden(i)) px[i] = tint(px[i], CAST)
        const x = i % w
        if (id[i] && ((x && gap(i, i - 1)) || (x < w - 1 && gap(i, i + 1)) || (i >= w && gap(i, i - w)))) px[i] = tint(px[i], EDGE)
      }
      return world
    },
  }
  return world
}

/** Where each pixel of a letter map lands when it stands at sx, sy. */
export function figurePixels(map, sx, sy, each) {
  const left = Math.floor(sx - map[0].length / 2)
  const top = Math.floor(sy) - map.length + 1
  map.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.') each(left + i, top + j, row[i], map.length - j)
  })
}
