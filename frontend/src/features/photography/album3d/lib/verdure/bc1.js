// Block compression, in the format graphics cards read directly.
//
// The wall is forty million pixels. As plain colour that is 220 MB of graphics
// memory; packed four by four into eight bytes each it is 28, and the card
// samples it faster besides, because less has to be fetched.

/** Encode `w`×`h` RGBA into `out` at block offset, a row of blocks at a time. */
export function encodeBC1(px, w, h, out, outOffset, outStride) {
  const words = new Uint16Array(out.buffer, out.byteOffset, out.byteLength >> 1)
  for (let by = 0; by < h; by += 4) {
    let o = (outOffset + (by >> 2) * outStride) >> 1
    for (let bx = 0; bx < w; bx += 4, o += 4) {
      const start = (by * w + bx) * 4
      let r0 = 255, g0 = 255, b0 = 255, r1 = 0, g1 = 0, b1 = 0, rs = 0, gs = 0, bs = 0
      for (let y = 0; y < 4; y++) {
        for (let i = start + y * w * 4, e = i + 16; i < e; i += 4) {
          const r = px[i], g = px[i + 1], b = px[i + 2]
          if (r < r0) r0 = r
          if (r > r1) r1 = r
          if (g < g0) g0 = g
          if (g > g1) g1 = g
          if (b < b0) b0 = b
          if (b > b1) b1 = b
          rs += r; gs += g; bs += b
        }
      }
      // The two end colours are opposite corners of the block's colour box.
      // Which corners depends on whether red and blue rise along with green.
      rs /= 16; gs /= 16; bs /= 16
      let rg = 0, bg = 0
      for (let y = 0; y < 4; y++) {
        for (let i = start + y * w * 4, e = i + 16; i < e; i += 4) {
          const g = px[i + 1] - gs
          rg += (px[i] - rs) * g
          bg += (px[i + 2] - bs) * g
        }
      }
      if (rg < 0) { const t = r0; r0 = r1; r1 = t }
      if (bg < 0) { const t = b0; b0 = b1; b1 = t }
      // Pulled in a little: the extremes are single pixels, and the two steps
      // between them serve the other fourteen better this way.
      const ir = (r1 - r0) / 18, ig = (g1 - g0) / 18, ib = (b1 - b0) / 18
      let c1 = (Math.round((r1 - ir) * 31 / 255) << 11) | (Math.round((g1 - ig) * 63 / 255) << 5) | Math.round((b1 - ib) * 31 / 255)
      let c0 = (Math.round((r0 + ir) * 31 / 255) << 11) | (Math.round((g0 + ig) * 63 / 255) << 5) | Math.round((b0 + ib) * 31 / 255)
      // The larger number must come first; the other order means transparency.
      if (c0 > c1) { const t = c0; c0 = c1; c1 = t }
      words[o] = c1
      words[o + 1] = c0
      if (c0 === c1) { words[o + 2] = 0; words[o + 3] = 0; continue }
      const hr = (c1 >> 11) * 255 / 31, hg = ((c1 >> 5) & 63) * 255 / 63, hb = (c1 & 31) * 255 / 31
      const dr = hr - (c0 >> 11) * 255 / 31, dg = hg - ((c0 >> 5) & 63) * 255 / 63, db = hb - (c0 & 31) * 255 / 31
      const k = 3 / (dr * dr + dg * dg + db * db)
      for (let half = 0; half < 2; half++) {
        let bits = 0
        for (let n = 0; n < 8; n++) {
          const i = start + ((half * 2 + (n >> 2)) * w + (n & 3)) * 4
          const t = ((hr - px[i]) * dr + (hg - px[i + 1]) * dg + (hb - px[i + 2]) * db) * k
          // 0 and 3 are the ends, coded 0 and 1; the steps between are 2 and 3.
          bits |= (t < 0.5 ? 0 : t < 1.5 ? 2 : t < 2.5 ? 3 : 1) << (n * 2)
        }
        words[o + 2 + half] = bits
      }
    }
  }
}

/** Half the size each way, averaging every four pixels into one. */
export function halve(px, w, h) {
  const nw = w >> 1, nh = h >> 1, out = new Uint8ClampedArray(nw * nh * 4)
  for (let y = 0, o = 0; y < nh; y++) {
    for (let x = 0, i = y * 2 * w * 4; x < nw; x++, i += 8, o += 4) {
      const j = i + w * 4
      out[o] = (px[i] + px[i + 4] + px[j] + px[j + 4] + 2) >> 2
      out[o + 1] = (px[i + 1] + px[i + 5] + px[j + 1] + px[j + 5] + 2) >> 2
      out[o + 2] = (px[i + 2] + px[i + 6] + px[j + 2] + px[j + 6] + 2) >> 2
      out[o + 3] = 255
    }
  }
  return out
}
