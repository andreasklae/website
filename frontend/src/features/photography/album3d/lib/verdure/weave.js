// The drawing turned into cloth: painted a strip at a time, faded, given its
// threads, and packed for the graphics card.

import { HEIGHT, WIDTH } from './brush.js'
import { encodeBC1, halve } from './bc1.js'
import { drawVerdure } from './verdure.js'

// Two and a half centuries of daylight. Read off the hanging this is drawn
// after, by comparing the two a tenth of their brightness at a time: old wool
// loses its blacks first, and what is left goes warm.
const FADE = {
  r: [[0, 14], [30, 46], [60, 82], [93, 118], [135, 160], [204, 222], [239, 240], [255, 250]],
  g: [[0, 10], [42, 50], [66, 76], [89, 101], [121, 136], [183, 194], [214, 215], [255, 246]],
  b: [[0, 10], [38, 43], [57, 60], [78, 78], [105, 106], [143, 148], [174, 177], [255, 236]],
}
const table = (points) => Float32Array.from({ length: 256 }, (_, v) => {
  const i = Math.max(1, points.findIndex(([x]) => x >= v))
  const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]]
  return y0 + ((y1 - y0) * (v - x0)) / (x1 - x0)
})

const noise = (n) => {
  let t = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39)
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296
}

/**
 * Fade the colours, and dye the wool unevenly: every weft thread is a slightly
 * different shade, and changes a little along its length as one bobbin runs
 * out and the next is let in. Measured from the wall, not from the strip, so
 * neighbouring strips agree.
 *
 * Only the colour goes by the thread. Stepping the edges the same way was tried
 * and is truer to a loom, but close to it simply looks like a coarse picture.
 */
function wool(px, w, h, x0, full) {
  const R = table(FADE.r), G = table(FADE.g), B = table(FADE.b)
  const thread = Math.max(1, Math.round(h / 1000))
  const run = full / 80
  for (let y = 0, i = 0; y < h; y++) {
    const row = Math.floor(y / thread)
    const own = noise(row * 7 + 1) * 0.045, broad = Math.sin(row * 0.071) * 0.01 + Math.sin(row * 0.0193 + 2) * 0.012
    const shift = Math.floor(noise(row + 9000) * full)
    for (let x = 0; x < w; x++, i += 4) {
      const k = 0.976 + own + broad + noise(row * 131 + Math.floor(((x0 + x + shift) % full) / run)) * 0.03
      const r = R[px[i]] * k, g = G[px[i + 1]] * k, b = B[px[i + 2]] * k
      // Fading dulls a colour as well as lifting it.
      const grey = (r * 0.3 + g * 0.59 + b * 0.11) * 0.17
      px[i] = r * 0.83 + grey
      px[i + 1] = g * 0.83 + grey
      px[i + 2] = b * 0.83 + grey
    }
  }
}

/**
 * Paint the wall. `canvasFor(w, h)` makes something to paint on, `rest` is
 * awaited between strips. Resolves to { width, height, levels }, with one
 * level per size if packed, or a single level of plain colour if not.
 */
export async function weaveWall({ height, packed, canvasFor, rest = () => null }) {
  const scale = height / HEIGHT
  const width = Math.round(WIDTH * scale)
  const strip = packed ? 512 : 320
  const cartoon = drawVerdure()
  const canvas = canvasFor(strip, height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  // As many halvings as keep every strip a whole number of blocks.
  const levels = []
  for (let k = 0; k < (packed ? 8 : 1); k++) {
    const w = width >> k, h = height >> k
    levels.push({ width: w, height: h, data: new Uint8Array(packed ? (w * h) / 2 : w * h * 4) })
  }

  for (let x0 = 0; x0 < width; x0 += strip) {
    ctx.setTransform(scale, 0, 0, scale, -x0, 0)
    cartoon.paint(ctx, x0 / scale, (x0 + strip) / scale)
    let px = ctx.getImageData(0, 0, strip, height).data
    wool(px, strip, height, x0, width)
    if (packed) {
      let w = strip, h = height
      levels.forEach((level, k) => {
        if (k) { px = halve(px, w, h); w >>= 1; h >>= 1 }
        encodeBC1(px, w, h, level.data, ((x0 >> k) >> 2) * 8, (level.width >> 2) * 8)
      })
    } else {
      for (let y = 0; y < height; y++) {
        levels[0].data.set(px.subarray(y * strip * 4, (y + 1) * strip * 4), (y * width + x0) * 4)
      }
    }
    await rest()
  }
  return { width, height, levels }
}
