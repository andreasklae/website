import { newPad, rgb } from './ink.js'

/**
 * Small solid models, turned to an angle and drawn once to a sprite, as the arcades did it. x is right,
 * y up, z away from you, in metres. Only used while the game is being got ready.
 */

/** Faces round a body given as slices along z: [z, half width below, half width above, bottom, top]. */
export function loft(slices, colour, { ends = colour, top = colour, under = null } = {}) {
  const ring = ([z, b, t, y0, y1]) => [[-b, y0, z], [-t, y1, z], [t, y1, z], [b, y0, z]]
  const faces = []
  slices.slice(1).forEach((s, i) => {
    const [a, b] = [ring(slices[i]), ring(s)]
    faces.push({ c: colour, at: [a[0], b[0], b[1], a[1]] }, { c: top, at: [a[1], b[1], b[2], a[2]] }, { c: colour, at: [a[2], b[2], b[3], a[3]] })
    if (under) faces.push({ c: under, at: [a[3], b[3], b[0], a[0]] })
  })
  faces.push({ c: ends, at: ring(slices[0]) }, { c: ends, at: ring(slices.at(-1)).reverse() })
  return faces
}
export const box = (x0, x1, y0, y1, z0, z1, c, more = {}) => shift(loft([[z0, (x1 - x0) / 2, (x1 - x0) / 2, y0, y1], [z1, (x1 - x0) / 2, (x1 - x0) / 2, y0, y1]], c, more), (x0 + x1) / 2, 0, 0)
export const shift = (faces, dx, dy, dz) => faces.map((f) => ({ ...f, at: f.at.map(([x, y, z]) => [x + dx, y + dy, z + dz]) }))

/** A flat mark facing backwards (towards you), forwards, or to one side, a little proud of what is behind it. */
export const mark = (x0, x1, y0, y1, z, c) => ({ c, flat: true, at: [[x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z]] })
export const sideMark = (x, z0, z1, y0, y1, c) => ({ c, flat: true, at: [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]] })
export const face = (c, ...at) => ({ c, at })
export const ball = (x, y, z, r, c) => ({ c, ball: r, at: [[x, y, z]] })

export function wheel(x, r, z, wide, { hub = '#b8b4c0', tyre = '#1c1822' } = {}) {
  const round = Array.from({ length: 12 }, (_, i) => [r + Math.sin(i * Math.PI / 6) * r, Math.cos(i * Math.PI / 6) * r])
  const [a, b] = [x - wide / 2, x + wide / 2]
  const small = round.map(([y, dz]) => [r + (y - r) * 0.58, dz * 0.58])
  return [
    ...round.map(([y, dz], i) => {
      const [y2, dz2] = round[(i + 1) % 12]
      return { c: tyre, flat: true, at: [[a, y, z + dz], [a, y2, z + dz2], [b, y2, z + dz2], [b, y, z + dz]] }
    }),
    ...[a, b].map((side) => ({ c: tyre, flat: true, at: round.map(([y, dz]) => [side, y, z + dz]) })),
    ...[a - 0.02, b + 0.02].map((side) => ({ c: hub, flat: true, at: small.map(([y, dz]) => [side, y, z + dz]) })),
  ]
}

const shaded = (colour, k) => {
  if (colour.endsWith('*')) return colour
  const q = Math.round(k * 14) / 14
  return `#${rgb(colour).map((v) => Math.round(Math.min(255, v * q)).toString(16).padStart(2, '0')).join('')}`
}

/**
 * Turns the model by `yaw` and draws it as seen from the game's own camera, `away` metres behind and `eye` up,
 * at `ppm` pixels a metre.
 */
export function render(faces, { yaw = 0, ppm = 16, away = 16, eye = 3.9, outline = null } = {}) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)]
  const turned = faces.map((f) => ({ ...f, at: f.at.map(([x, y, z]) => [x * c + z * s, y, z * c - x * s]) }))
  const see = ([x, y, z]) => { const k = ppm * away / (away + z); return [x * k, (eye - y) * k - eye * ppm, 1 / (away + z), k] }
  const seen = turned.map((f) => f.at.map(see))
  let [x0, x1, y0, y1] = [0, 0, 0, 0]
  seen.forEach((ps, i) => ps.forEach(([x, y, , k]) => {
    const r = (turned[i].ball || 0) * k
    x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r)
  }))
  const [ox, oy] = [Math.ceil(-x0) + 2, Math.ceil(-y0) + 2]
  const pad = newPad(ox + Math.ceil(x1) + 2, oy + Math.ceil(y1) + 2)
  const near = new Float64Array(pad.w * pad.h)
  const dot = (x, y, d, colour) => {
    if (x < 0 || y < 0 || x >= pad.w || y >= pad.h || d <= near[y * pad.w + x]) return
    near[y * pad.w + x] = d
    pad.data[y * pad.w + x] = colour
  }
  turned.forEach((f, i) => {
    const ps = seen[i].map(([x, y, d]) => [x + ox, y + oy, d])
    if (f.ball) {
      const [x, y, d] = ps[0]
      const r = f.ball * seen[i][0][3]
      const [bright, plain, dim] = [1.15, 0.92, 0.68].map((k) => pad.of(shaded(f.c, k)))
      for (let v = Math.floor(y - r); v <= y + r; v++) {
        for (let u = Math.floor(x - r); u <= x + r; u++) {
          const [dx, dy] = [(u + 0.5 - x) / r, (v + 0.5 - y) / r]
          if (dx * dx + dy * dy <= 1) dot(u, v, d * 1.004, dx + dy < -0.5 ? bright : dx + dy > 0.6 ? dim : plain)
        }
      }
      return
    }
    const [a, b, e] = f.at
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const len = Math.hypot(...n) || 1
    n = n.map((k) => k / len)
    // Whichever side of it is towards you.
    if (n[0] * a[0] + n[1] * (a[1] - eye) + n[2] * (a[2] + away) > 0) n = n.map((k) => -k)
    // The sun is low over the fjord, to the left, and the sky lights what faces up.
    const k = f.flat ? 1 : 0.62 + 0.34 * Math.max(0, -n[0] * 0.8 + n[1] * 0.45 - n[2] * 0.4) + 0.2 * Math.max(0, n[1])
    const colour = pad.of(shaded(f.c, k))
    for (let t = 1; t + 1 < ps.length; t++) {
      const [p, q, r] = [ps[0], ps[t], ps[t + 1]]
      const area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
      if (Math.abs(area) < 1e-6) continue
      for (let y = Math.floor(Math.min(p[1], q[1], r[1])); y <= Math.max(p[1], q[1], r[1]); y++) {
        for (let x = Math.floor(Math.min(p[0], q[0], r[0])); x <= Math.max(p[0], q[0], r[0]); x++) {
          const [cx, cy] = [x + 0.5, y + 0.5]
          const w1 = ((cx - p[0]) * (r[1] - p[1]) - (cy - p[1]) * (r[0] - p[0])) / area
          const w2 = ((q[0] - p[0]) * (cy - p[1]) - (q[1] - p[1]) * (cx - p[0])) / area
          if (w1 < -1e-6 || w2 < -1e-6 || w1 + w2 > 1 + 1e-6) continue
          dot(x, y, (p[2] + (q[2] - p[2]) * w1 + (r[2] - p[2]) * w2) * (f.flat ? 1.0015 : 1), colour)
        }
      }
    }
  })
  if (outline) pad.outline(outline)
  return pad.sprite(pad.w / ppm, ox, oy)
}
