/** Pixels as the canvas keeps them: one 32-bit number each, red lowest. */
export const pack = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0

const cache = new Map()
/** '#rrggbb' to [r, g, b]. */
export function rgb(hex) {
  if (!cache.has(hex)) cache.set(hex, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  return cache.get(hex)
}
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

/** The order in which a 4 by 4 block fills up, for blending two colours without a third. */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

/**
 * Light on a thing: how much of each colour comes back, and how much haze is in front of it.
 * One object is used over and over, so that a frame leaves nothing to clean up.
 */
export const newLight = () => ({ r: 1, g: 1, b: 1, fog: 0, hr: 0, hg: 0, hb: 0 })

export function lit(c, l) {
  const f = l.fog
  const r = c[0] * l.r * (1 - f) + l.hr * f
  const g = c[1] * l.g * (1 - f) + l.hg * f
  const b = c[2] * l.b * (1 - f) + l.hb * f
  return (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0
}

/** Something to draw on. No smoothing anywhere: a pixel is one colour or the other. */
export function newInk(w, h, px = new Uint32Array(w * h)) {
  const lo = new Float64Array(h)
  const hi = new Float64Array(h)
  let [top, end] = [h, 0]
  const tint = new Uint32Array(256)

  const edge = (xa, ya, xb, yb) => {
    if (ya > yb) { let t = xa; xa = xb; xb = t; t = ya; ya = yb; yb = t }
    const from = Math.max(0, Math.ceil(ya - 0.5))
    const to = Math.min(h, Math.ceil(yb - 0.5))
    if (from >= to) return
    const by = (xb - xa) / (yb - ya)
    let x = xa + (from + 0.5 - ya) * by
    for (let y = from; y < to; y++, x += by) {
      if (x < lo[y]) lo[y] = x
      if (x > hi[y]) hi[y] = x
    }
    if (from < top) top = from
    if (to > end) end = to
  }
  const span = (y, x0, x1, c) => {
    const a = y * w + (x0 < 0 ? 0 : x0)
    const b = y * w + (x1 > w ? w : x1)
    if (b - a > 24) px.fill(c, a, b)
    else for (let i = a; i < b; i++) px[i] = c
  }
  const flood = (c) => {
    for (let y = top; y < end; y++) span(y, Math.ceil(lo[y] - 0.5), Math.ceil(hi[y] - 0.5), c)
  }
  const fresh = () => { lo.fill(1e9); hi.fill(-1e9); top = h; end = 0 }

  const ink = {
    w,
    h,
    px,
    /** Four corners in order round it, bulging nowhere inwards. */
    quad(xa, ya, xb, yb, xc, yc, xd, yd, c) {
      const high = Math.min(ya, yb, yc, yd)
      const low = Math.max(ya, yb, yc, yd)
      if (low < 0 || high > h || Math.max(xa, xb, xc, xd) < 0 || Math.min(xa, xb, xc, xd) > w) return
      const [f, t] = [Math.max(0, Math.floor(high)), Math.min(h, Math.ceil(low) + 1)]
      for (let y = f; y < t; y++) { lo[y] = 1e9; hi[y] = -1e9 }
      top = h; end = 0
      edge(xa, ya, xb, yb); edge(xb, yb, xc, yc); edge(xc, yc, xd, yd); edge(xd, yd, xa, ya)
      flood(c)
    },
    poly(points, c) {
      fresh()
      points.forEach((p, i) => { const q = points[(i + 1) % points.length]; edge(p[0], p[1], q[0], q[1]) })
      flood(c)
    },
    rect(x, y, rw, rh, c) {
      x = Math.round(x); y = Math.round(y)
      for (let k = Math.max(0, y); k < Math.min(h, y + rh); k++) span(k, x, x + rw, c)
    },
    line(xa, ya, xb, yb, c) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))))
      if (n > 4000) return
      for (let i = 0; i <= n; i++) {
        const x = Math.floor(xa + (xb - xa) * i / n)
        const y = Math.floor(ya + (yb - ya) * i / n)
        if (x >= 0 && x < w && y >= 0 && y < h) px[y * w + x] = c
      }
    },
    /** Half as bright within an ellipse. */
    shadow(x, y, rw, rh) {
      for (let k = Math.max(0, Math.ceil(y - rh)); k <= Math.min(h - 1, y + rh); k++) {
        const half = rw * Math.sqrt(Math.max(0, 1 - ((k - y) / rh) ** 2))
        for (let i = Math.max(0, Math.round(x - half)); i < Math.min(w, x + half); i++) px[k * w + i] = ((px[k * w + i] >>> 1) & 0x7f7f7f) | 0xff000000
      }
    },
    /** Every other pixel in one colour, or a share of them. */
    veil(c, share, y0 = 0, y1 = h) {
      for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) if (BAYER[(y & 3) * 4 + (x & 3)] < share) px[y * w + x] = c
    },
    /**
     * A sprite standing with its foot at x, y, so many times its own size, under this light.
     * Colours that shine by themselves are not dimmed. `swap` gives one a different colour,
     * and nothing is drawn from the row `floor` and down.
     */
    blit(s, x, y, size, light, flip = false, swap = null, floor = h) {
      const dw = s.w * size
      const dh = s.h * size
      const left = x - (flip ? s.w - s.ax : s.ax) * size
      const up = y - s.ay * size
      const x0 = Math.max(0, Math.round(left))
      const x1 = Math.min(w, Math.round(left + dw))
      const y0 = Math.max(0, Math.round(up))
      const y1 = Math.min(h, Math.round(up + dh), Math.round(floor))
      if (x0 >= x1 || y0 >= y1) return
      const { r, g, b, fog } = light
      s.colours.forEach((c, i) => {
        if (s.glow[i]) { light.r = light.g = light.b = 1; light.fog = fog * 0.4 }
        tint[i] = lit(swap?.[i] ?? c, light)
        light.r = r; light.g = g; light.b = b; light.fog = fog
      })
      const by = 1 / size
      const { data } = s
      for (let k = y0; k < y1; k++) {
        const row = Math.min(s.h - 1, Math.max(0, Math.floor((k + 0.5 - up) * by))) * s.w
        let u = (x0 + 0.5 - left) * by
        let step = by
        if (flip) { u = s.w - u; step = -by }
        for (let i = k * w + x0, last = k * w + x1; i < last; i++, u += step) {
          const c = data[row + (u | 0)]
          if (c) px[i] = tint[c]
        }
      }
    },
  }
  return ink
}

/**
 * A sprite being painted: each pixel is a number into the sprite's own few colours, 0 for nothing,
 * so that one sprite serves for sunset, night and tunnel. A colour ending in * shines by itself.
 */
export function newPad(w, h) {
  const data = new Uint8Array(w * h)
  const names = [null]
  const of = (c) => {
    if (!c) return 0
    let i = names.indexOf(c)
    if (i < 0) i = names.push(c) - 1
    return i
  }
  const pad = {
    w,
    h,
    data,
    names,
    of,
    dot(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) data[y * w + x] = of(c) },
    at: (x, y) => (x >= 0 && x < w && y >= 0 && y < h ? data[y * w + x] : 0),
    rect(x, y, rw, rh, c) { for (let k = 0; k < rh; k++) for (let i = 0; i < rw; i++) pad.dot(x + i, y + k, c) },
    oval(x, y, rx, ry, c) {
      for (let k = Math.floor(-ry); k <= ry; k++) for (let i = Math.floor(-rx); i <= rx; i++) if ((i / rx) ** 2 + (k / ry) ** 2 <= 1) pad.dot(x + i, y + k, c)
    },
    line(xa, ya, xb, yb, c, thick = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))))
      for (let i = 0; i <= n; i++) {
        const [x, y] = [xa + (xb - xa) * i / n, ya + (yb - ya) * i / n]
        if (thick === 1) pad.dot(x, y, c)
        else pad.rect(Math.round(x - thick / 2), Math.round(y - thick / 2), thick, thick, c)
      }
    },
    /** Any outline, filled by crossing it row by row. */
    poly(points, c) {
      for (let y = 0; y < h; y++) {
        const xs = []
        points.forEach(([xa, ya], i) => {
          const [xb, yb] = points[(i + 1) % points.length]
          if ((ya <= y + 0.5) !== (yb <= y + 0.5)) xs.push(xa + (y + 0.5 - ya) / (yb - ya) * (xb - xa))
        })
        xs.sort((a, b) => a - b)
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) pad.dot(x, y, c)
      }
    },
    /** A thin dark edge round what is there. */
    outline(c) {
      const was = data.slice()
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (was[y * w + x]) continue
          if ((x && was[y * w + x - 1]) || (x < w - 1 && was[y * w + x + 1]) || (y && was[(y - 1) * w + x]) || (y < h - 1 && was[(y + 1) * w + x])) pad.dot(x, y, c)
        }
      }
    },
    /** Done: `metres` is how wide the whole of it is in the world. It stands on ax, ay. */
    sprite(metres, ax = w / 2, ay = h) {
      return { w, h, data, ax, ay, scale: metres / w, colours: names.map((n) => (n ? rgb(n.slice(0, 7)) : [0, 0, 0])), glow: names.map((n) => !!n && n.endsWith('*')), index: of }
    },
  }
  return pad
}
