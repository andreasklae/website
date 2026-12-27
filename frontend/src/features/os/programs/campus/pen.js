// For pictures seen straight on: the rooms, the train journey and Berlin.
import { blend, dither, hex, tint } from './color.js'
import { figurePixels } from './iso.js'

/** `ground` is the colour of the bare picture; without one it is see-through. */
export function newPen(w, h, ground) {
  const px = new Uint32Array(w * h).fill(ground ? hex(ground) : 0)
  const id = new Uint8Array(w * h)
  let who = 0
  let edge = [0, 0, w, h]

  const dot = (x, y, c) => {
    x = Math.round(x); y = Math.round(y)
    if (!c || x < edge[0] || y < edge[1] || x >= edge[2] || y >= edge[3]) return
    px[y * w + x] = hex(c)
    id[y * w + x] = who
  }
  const each = (x, y, wide, high, f) => {
    for (let v = 0; v < high; v++) for (let u = 0; u < wide; u++) dot(x + u, y + v, f(u, v))
  }
  const rect = (x, y, wide, high, c) => each(x, y, wide, high, () => c)
  /** Rows of a shape, from its corners. */
  const rows = (points, f) => {
    const ys = points.map((p) => p[1])
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(h - 1, Math.max(...ys)); y++) {
      const xs = []
      points.forEach(([xa, ya], i) => {
        const [xb, yb] = points[(i + 1) % points.length]
        if ((ya <= y + 0.5) !== (yb <= y + 0.5)) xs.push(xa + (y + 0.5 - ya) / (yb - ya) * (xb - xa))
      })
      xs.sort((a, b) => a - b)
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) f(x, y)
    }
  }
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h

  return {
    w, h, px, id, dot, each, rect,
    /** What is drawn from now on belongs to this thing, so that it can be lit up. */
    use(n) { who = n },
    /** Nothing outside this box is painted while `draw` runs. */
    within(x, y, wide, high, draw) { edge = [x, y, x + wide, y + high]; draw(); edge = [0, 0, w, h] },
    line(xa, ya, xb, yb, c, thick = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))))
      for (let i = 0; i <= n; i++) rect(Math.round(xa + (xb - xa) * i / n - (thick - 1) / 2), Math.round(ya + (yb - ya) * i / n - (thick - 1) / 2), thick, thick, c)
    },
    /** A string hanging between two points. */
    swag(xa, ya, xb, yb, sag, c) {
      const n = Math.abs(xb - xa) + Math.abs(yb - ya) + sag * 2
      for (let i = 0; i <= n; i++) dot(xa + (xb - xa) * i / n, ya + (yb - ya) * i / n + sag * 4 * (i / n) * (1 - i / n), c)
    },
    oval(cx, cy, rx, ry, c) {
      for (let y = Math.floor(-ry); y <= ry; y++) for (let x = Math.floor(-rx); x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) dot(cx + x, cy + y, typeof c === 'function' ? c(x / rx, y / ry) : c)
    },
    ring(cx, cy, r, thick, c) {
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d <= r && d > r - thick) dot(cx + x, cy + y, c) }
    },
    poly: (points, c) => rows(points, (x, y) => dot(x, y, typeof c === 'function' ? c(x, y) : c)),
    /** From one colour to the next, downwards, melted together. */
    fade(x, y, wide, high, colours) {
      each(x, y, wide, high, (u, v) => {
        const k = v / high * (colours.length - 1)
        return colours[Math.floor(k) + (dither(x + u, y + v, k % 1) ? 1 : 0)]
      })
    },
    /** A raised piece of something: face, lit edge, dark edge. */
    slab(x, y, wide, high, [face, light, dark], line) {
      if (line) rect(x - 1, y - 1, wide + 2, high + 2, line)
      each(x, y, wide, high, (u, v) => (v === 0 || u === 0 ? light : v === high - 1 || u === wide - 1 ? dark : face))
    },
    /** Shadow or coloured light on what is there already. */
    wash(points, colour, share = 1) {
      rows(points, (x, y) => { if (inside(x, y) && dither(x, y, share)) px[y * w + x] = tint(px[y * w + x], colour) })
    },
    beam(points, c, strength) {
      rows(points, (x, y) => { if (inside(x, y)) px[y * w + x] = blend(px[y * w + x], hex(c), strength) })
    },
    shade(x, y, wide, high, colour = [0.68, 0.62, 0.78]) {
      [x, y, wide, high] = [x, y, wide, high].map(Math.round)
      for (let j = Math.max(0, y); j < Math.min(h, y + high); j++) for (let i = Math.max(0, x); i < Math.min(w, x + wide); i++) px[j * w + i] = tint(px[j * w + i], colour)
    },
    /** A letter map standing at x, y, each letter k pixels wide. */
    figure(map, colours, x, y, k = 1) {
      figurePixels(map, 0, 0, (u, v, letter) => rect(x + u * k, y + (v + 1) * k - k, k, k, colours[letter]))
    },
    /** A floor running away from us, from this line and down. The texture is told how far across and how far in. */
    floor(top, f) {
      const [eye, middle] = [top - 90, w / 2]
      each(0, top, w, h - top, (x, v) => {
        const k = 200 / (v + top - eye)
        return f((x - middle) * k, k * 100, x, v + top)
      })
    },
  }
}
