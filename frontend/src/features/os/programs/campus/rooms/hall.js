// The great hall: columns, a painted sunrise, and one large book.
import { dither, noise } from '../color.js'
import { spread } from './layout.js'

function column(p, x, top, foot, r) {
  p.each(x - r, top, r * 2, foot - top, (u) => {
    const k = (u + 0.5) / r - 1
    if (Math.floor(u) % 5 === 4) return k < 0.2 ? '#d9c8b0' : '#a8928c'
    return k < -0.55 ? '#efe0c8' : k < 0.1 ? '#fffaf0' : k < 0.55 ? '#e6d6c0' : '#c4b0a4'
  })
  for (const [y, w, h] of [[top - 5, r + 6, 5], [top, r + 3, 4], [foot - 9, r + 3, 4], [foot - 5, r + 6, 6]]) p.slab(x - w, y, w * 2, h, ['#f4e8d4', '#ffffff', '#c4b0a4'], '#8d7468')
}

function shelf(p, x, y, w, h) {
  p.slab(x, y, w, h, ['#7d4a30', '#a4673c', '#54301f'], '#3a2428')
  const colours = ['#a83a34', '#2f6d6a', '#c98f34', '#4c5a7d', '#7a4a5c', '#e0cfa8']
  for (let row = y + 4; row + 22 < y + h; row += 25) {
    p.rect(x + 3, row, w - 6, 22, '#3a2428')
    for (let u = x + 4, i = 0; u < x + w - 7; i++) {
      const [bw, bh] = [3 + Math.floor(noise(i, row) * 3), 14 + Math.floor(noise(row, i) * 7)]
      const c = colours[Math.floor(noise(i + x, row) * 6)]
      p.rect(u, row + 22 - bh, bw, bh, c); p.rect(u, row + 22 - bh + 3, bw, 1, '#f0d9a0')
      u += bw + (noise(i, row + 5) > 0.9 ? 4 : 0) + 1
    }
  }
}

export function hall(p, n) {
  p.fade(0, 0, 416, 212, ['#d9b88a', '#e6c898', '#dcb884'])
  p.slab(0, 0, 416, 14, ['#f4e8d4', '#ffffff', '#c4a888']); p.each(0, 14, 416, 5, (u) => (u % 10 < 5 ? '#f4e8d4' : '#b99a78'))
  // The mural: the sun coming up out of the sea, in rays of every colour.
  p.slab(74, 28, 268, 118, ['#c99a4c', '#ffe09a', '#8a5f2a'], '#6b4a34')
  const [sx, sy] = [208, 98]
  p.each(79, 33, 258, 108, (u, v) => {
    const [x, y] = [79 + u, 33 + v]
    const [dx, dy] = [x - sx, y - sy]
    const r = Math.hypot(dx, dy)
    if (r < 13) return r < 9 ? '#fffdf0' : '#fff0a8'
    const shore = 112 + Math.sin(x * 0.06) * 3 + Math.abs(x - 208) * -0.1
    if (y > shore + 14) return noise(x >> 2, y >> 1) > 0.55 ? '#7a8f5a' : noise(x >> 1, y) > 0.8 ? '#c4885a' : '#5f7a58'
    if (y > shore + 1) return Math.abs(dx) < 7 + noise(y) * 8 ? '#fff0a8' : noise(x >> 3, y) > 0.62 ? '#e0c490' : noise(x >> 3, y) > 0.35 ? '#6f9ab4' : '#4f7a9c'
    const ray = Math.floor((Math.atan2(dy, dx) / Math.PI + 1) * 22)
    const far = r / 150
    if (r < 24) return dither(x, y, (r - 13) / 11) ? '#ffd766' : '#fff0a8'
    const warm = ['#ffd766', '#f7a85c', '#fbe9b8', '#ee8f6a', '#ffe28a'][ray % 5]
    const cool = ['#8fb8c4', '#b48fb0', '#a9cfc4', '#7f9fc4', '#d9a0a8'][ray % 5]
    return dither(x, y, far * 1.5 - 0.15) ? cool : warm
  })
  shelf(p, -6, 60, 48, 150); shelf(p, 374, 60, 48, 150)
  p.rect(0, 200, 416, 12, '#8f5838'); p.rect(0, 200, 416, 1, '#c98d55')
  p.floor(212, (u, d) => {
    if (Math.abs(u) < 32) return Math.abs(u) > 28 ? '#d9a441' : Math.floor(d / 6) % 2 ? '#a83a3e' : '#9c3439'
    return (Math.floor(u / 26 + 400) + Math.floor(d / 11)) % 2 ? '#f0e2ca' : '#c9a88c'
  })
  for (const x of [58, 358]) { p.wash([[x + 12, 24], [x + 28, 24], [x + 28, 212], [x + 12, 212]], [0.78, 0.7, 0.8]); column(p, x, 24, 222, 12) }
  for (const x of [150, 250]) p.beam([[x - 60, 19], [x - 30, 19], [x + 70, 304], [x + 10, 304]], '#fff3c8', 0.13)

  const things = spread(n, { x: 82, y: 118, w: 252, h: 118, gap: 8, max: 184 }).map(({ x, y, w, h }, i) => {
    p.use(i + 1)
    const [m, foot] = [Math.round(x + w / 2), y + h]
    const book = Math.min(96, h)
    p.oval(m + 5, foot + 40, 46, 6, '#6b2a30')
    p.poly([[m - 10, y + book - 8], [m + 10, y + book - 8], [m + 15, foot + 34], [m - 15, foot + 34]], (u) => (u < m - 5 ? '#c98d55' : u < m + 4 ? '#a4673c' : '#7d4a30'))
    p.slab(m - 26, foot + 32, 52, 8, ['#a4673c', '#d99a63', '#6b4030'], '#3a2428')
    p.slab(x - 4, y + book - 12, w + 8, 9, ['#a4673c', '#e0a870', '#6b4030'], '#3a2428')
    p.slab(x, y + 3, w, book - 14, ['#8e2f33', '#c1503e', '#5a1f28'], '#3a1c24')
    // Pages curve down into the fold.
    p.each(x + 4, y, w - 8, book - 14, (u, v) => {
      const k = Math.abs(x + 4 + u - m) / (w / 2)
      const lift = Math.round(Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.75) * 5) - 4
      if (v < -lift + 2 || v > book - 18 - lift) return null
      if (v > book - 21 - lift) return v % 2 ? '#c9b48c' : '#efe0bc'
      return k < 0.02 ? '#b99f78' : k < 0.07 ? '#dcc79c' : k < 0.14 ? '#efe0bc' : '#fff6de'
    })
    // An old woodcut on the left page: a lamp that is lit.
    if (w > 120) {
      const [a, b] = [x + w * 0.25 + 1, y + 34]
      p.ring(a, b, 23, 1.2, '#8a5a3c'); p.ring(a, b, 20, 1, '#c9a070')
      for (let k = 0; k < 12; k++) p.line(a + Math.cos(k * 0.524) * 11, b - 3 + Math.sin(k * 0.524) * 11, a + Math.cos(k * 0.524) * 16, b - 3 + Math.sin(k * 0.524) * 16, '#d9853c')
      p.oval(a, b - 5, 4, 6, '#e8a23c'); p.oval(a, b - 4, 2, 3.5, '#ffe9a0')
      p.poly([[a - 12, b + 4], [a + 13, b + 4], [a + 7, b + 12], [a - 6, b + 12]], '#7a4a32'); p.rect(a - 5, b + 12, 11, 2, '#7a4a32')
      for (let l = 0; l < 3; l++) p.rect(a - 22 + l * 3, b + 29 + l * 4, 44 - l * 6, 1, '#b39a78')
    }
    p.poly([[m + 6, y + 2], [m + 11, y + 2], [m + 11, y + book + 8], [m + 8, y + book + 4], [m + 6, y + book + 8]], (u, v) => (v > y + book - 16 || v < y + 4 ? '#d9a441' : null))
    p.use(0)
    const half = w > 120
    return { area: [x, y - 4, w, book + 6], plate: half ? [m + 8, y + 10, w / 2 - 20, book - 34] : [x + 10, y + 10, w - 20, book - 34] }
  })
  return { things, ink: 'page' }
}
