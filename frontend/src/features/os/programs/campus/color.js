// Colours as the canvas keeps them: one 32-bit number each, red lowest.

export const pack = (r, g, b) => (0xff000000 | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0

const cache = new Map()
/** '#rrggbb' to a pixel. */
export function hex(c) {
  let v = cache.get(c)
  if (v === undefined) cache.set(c, (v = pack(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16))))
  return v
}

/** A pixel seen through coloured light: shadows are cooler than what they fall on, not just darker. */
export const tint = (p, [r, g, b]) => pack((p & 255) * r, ((p >> 8) & 255) * g, ((p >> 16) & 255) * b)

export const blend = (p, q, t) => pack(
  (p & 255) * (1 - t) + (q & 255) * t,
  ((p >> 8) & 255) * (1 - t) + ((q >> 8) & 255) * t,
  ((p >> 16) & 255) * (1 - t) + ((q >> 16) & 255) * t,
)

/** The order in which a 4 by 4 block fills up, for melting two colours together without a third. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
export const dither = (x, y, share) => BAYER[(y & 3) * 4 + (x & 3)] < share

/** The same number from 0 to 1 every time, so a picture is the same picture every time. */
export function noise(x, y = 0) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
