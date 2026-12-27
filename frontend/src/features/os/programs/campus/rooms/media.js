// The foyer of the cinema: posters in lit frames, a red carpet, and popcorn.
import { dither, noise } from '../color.js'
import { spread } from './layout.js'

/** One picture for each poster, in a box of its own: a speech, a front page, a projector, an eye. */
const POSTERS = [
  (p, x, y, w, h) => {
    p.fade(x, y, w, h, ['#2f3a6a', '#7a4a78', '#e07a5a', '#ffc46a'])
    const [m, foot] = [x + w / 2, y + h]
    for (let i = 0; i < 9; i++) p.poly([[m, foot - 40], [m + (i - 4) * 26 - 7, y], [m + (i - 4) * 26 + 6, y]], (u, v) => (dither(u, v, 0.28) ? '#ffe9b0' : null))
    p.oval(m, foot - 48, 7, 8, '#3a2440'); p.poly([[m - 17, foot - 22], [m - 9, foot - 40], [m + 9, foot - 40], [m + 17, foot - 22]], '#3a2440')
    p.poly([[m - 3, foot - 40], [m + 3, foot - 40], [m, foot - 30]], '#fff3d8'); p.line(m, foot - 39, m, foot - 31, '#c1303a', 2)
    p.poly([[m - 21, foot - 25], [m + 21, foot - 25], [m + 16, foot], [m - 16, foot]], '#8e2f3c'); p.rect(m - 22, foot - 27, 44, 3, '#c1503e')
    for (const i of [-8, 0, 8]) { p.line(m + i, foot - 27, m + i * 0.6, foot - 34, '#1f1a30'); p.oval(m + i * 0.6, foot - 35, 2, 2, '#d9d3e0') }
  },
  (p, x, y, w, h) => {
    p.rect(x, y, w, h, '#f0b545')
    for (let i = 0; i < h; i += 2) for (let u = i % 4; u < w; u += 4) if (dither(u, i, 0.55 - i / h)) p.dot(x + u, y + i, '#d9822b')
    const [a, b] = [x + w / 2 - 25, y + 8]
    p.poly([[a + 5, b + 7], [a + 55, b + 2], [a + 58, b + 68], [a + 8, b + 72]], '#a85a24')
    p.poly([[a, b + 4], [a + 50, b], [a + 53, b + 66], [a + 3, b + 70]], '#fff8e4')
    for (let i = 0; i < 10; i++) p.rect(a + 6 + i * 4, b + 8 - Math.floor(i / 3), 3, 6, '#2a2438')
    p.rect(a + 5, b + 18, 41, 1, '#2a2438'); p.rect(a + 6, b + 22, 22, 18, '#5f7f9a'); p.oval(a + 17, b + 30, 4, 4, '#ffe9b0'); p.poly([[a + 6, b + 40], [a + 14, b + 32], [a + 21, b + 37], [a + 28, b + 33], [a + 28, b + 40]], '#2f4a63')
    for (let i = 0; i < 6; i++) p.rect(a + 31, b + 22 + i * 3, 14 - (i % 3) * 2, 1, '#8d8490')
    for (let i = 0; i < 6; i++) { p.rect(a + 6, b + 44 + i * 3, 19 - (i % 2) * 4, 1, '#8d8490'); p.rect(a + 28, b + 44 + i * 3, 19 - (i % 3) * 3, 1, '#8d8490') }
  },
  (p, x, y, w, h) => {
    p.fade(x, y, w, h, ['#16243f', '#24466a', '#3f7a8a'])
    const [m, b] = [x + w / 2, y + 30]
    for (let i = 0; i < 16; i++) p.dot(x + noise(i, 3) * w, y + noise(i, 8) * h * 0.6, '#d3e6cf')
    p.oval(m + 6, b, 24, 24, (u, v) => (u + v < -0.35 ? '#fffbe0' : u + v < 0.7 ? '#fbeab4' : '#e6c98a'))
    for (const [u, v, r] of [[-4, -8, 4], [12, 4, 5], [-6, 10, 3]]) p.oval(m + 6 + u, b + v, r, r, '#d9bf84')
    p.poly([[m - 8, y + h - 24], [x + w, y + h - 52], [x + w, y + h - 8]], (u, v) => (dither(u, v, 0.5) ? '#ffe9a0' : null))
    p.rect(m - 26, y + h - 24, 20, 12, '#d8dbe0'); p.rect(m - 26, y + h - 14, 20, 3, '#8f96a8'); p.rect(m - 6, y + h - 21, 5, 6, '#f7c23c')
    for (const u of [-24, -10]) { p.oval(m + u, y + h - 30, 7, 7, '#d8443c'); p.oval(m + u, y + h - 30, 3, 3, '#16243f') }
    p.line(m - 18, y + h - 11, m - 24, y + h, '#d8dbe0', 2); p.line(m - 14, y + h - 11, m - 8, y + h, '#d8dbe0', 2)
  },
  (p, x, y, w, h) => {
    for (let i = 0; i < 6; i++) p.rect(x + Math.floor(i * w / 6), y, Math.ceil(w / 6), h, ['#e2574a', '#f0954a', '#f7cf5a', '#6fb59d', '#3f8aa8', '#5a4a8a'][i])
    const [m, b] = [x + w / 2, y + h / 2]
    p.poly([[m - 33, b], [m - 16, b - 17], [m, b - 21], [m + 16, b - 17], [m + 33, b], [m + 16, b + 17], [m, b + 21], [m - 16, b + 17]], '#fffaf0')
    p.oval(m, b, 16, 16, '#24304f')
    for (let i = 0; i < 6; i++) { const [c, d] = [i * 1.047, (i + 1.5) * 1.047]; p.poly([[m + Math.cos(c) * 15, b + Math.sin(c) * 15], [m + Math.cos(d) * 14, b + Math.sin(d) * 14], [m + Math.cos(d) * 5, b + Math.sin(d) * 5]], i % 2 ? '#4a6a94' : '#38507a') }
    p.oval(m, b, 5, 5, '#10162a'); p.rect(m - 8, b - 9, 4, 4, '#ffffff')
    for (let i = -3; i <= 3; i++) p.line(m + i * 9, b - 22 + Math.abs(i) * 3, m + i * 11, b - 29 + Math.abs(i) * 4, '#24304f', 2)
  },
]

export function media(p, n) {
  p.each(0, 0, 416, 214, (x, y) => {
    const u = x % 26
    if (u === 0 || u === 25) return '#7a2a3c'
    const d = Math.abs(u - 13) + Math.abs((y % 34) - 17)
    return d === 9 ? '#c98f4a' : d < 3 ? '#a8444a' : u < 13 ? '#96384a' : '#8d3345'
  })
  // A coffered ceiling with rows of lamps, and velvet at both ends.
  p.each(0, 0, 416, 20, (x, y) => (y > 16 ? '#e0a93f' : y > 14 ? '#8a5a26' : (x % 13) > 4 && (x % 13) < 9 && y > 5 && y < 10 ? '#fff2b0' : '#5a2233'))
  p.each(0, 20, 416, 34, (x, y) => (dither(x, y + 20, 0.42 - y / 80) ? '#c0604f' : null))
  for (const [x, turn] of [[0, 1], [386, -1]]) {
    p.each(x, 20, 30, 192, (u, v) => {
      const s = (turn > 0 ? u : 29 - u) + (v > 118 && v < 128 ? 2 : 0)
      if (s > 28 - Math.abs(v - 122) * -0.03) return null
      return ['#e2484a', '#c6343e', '#a42636', '#7d1a2d'][Math.floor(s / 2) % 4]
    })
    p.rect(x, 141, 30, 4, '#e0a93f'); p.rect(x, 144, 30, 1, '#8a5a26')
  }
  p.rect(0, 204, 416, 10, '#4f1f30'); p.rect(0, 204, 416, 2, '#e0a93f')
  p.floor(214, (u, d) => {
    const [a, b] = [((u % 44) + 44) % 44 - 22, (d % 30) - 15]
    const r = Math.abs(a) / 22 + Math.abs(b) / 15
    return Math.abs(r - 0.8) < 0.09 ? '#e0a93f' : r < 0.25 ? '#ffd98a' : Math.floor(d / 30) % 2 ? '#8e2838' : '#99303e'
  })

  const things = spread(n, { x: 34, y: 32, w: 348, h: 176, gap: 9, max: 104 }).map(({ x, y, w, h }, i) => {
    p.use(i + 1)
    p.shade(x + 4, y + 5, w, h)
    p.slab(x, y, w, h, ['#c98f34', '#ffdc8a', '#7d5220'], '#3a1624')
    for (let u = 3; u < w - 2; u += 6) { p.rect(x + u, y + 2, 2, 2, '#fff6c8'); p.rect(x + u, y + h - 4, 2, 2, '#fff6c8') }
    for (let v = 8; v < h - 6; v += 6) { p.rect(x + 2, y + v, 2, 2, '#fff6c8'); p.rect(x + w - 4, y + v, 2, 2, '#fff6c8') }
    const text = Math.min(56, h - 14)
    p.rect(x + 6, y + 6, w - 12, h - 12, '#1f1626')
    if (h > 120) p.within(x + 7, y + 7, w - 14, h - 15 - text, () => POSTERS[i % 4](p, x + 7, y + 7, w - 14, h - 15 - text))
    p.rect(x + 7, y + h - 7 - text, w - 14, text - 1, '#fff3d8'); p.rect(x + 7, y + h - 7 - text, w - 14, 2, ['#c1303a', '#d9822b', '#24466a', '#5a4a8a'][i % 4])
    p.beam([[x + 8, y + 7], [x + 22, y + 7], [x + 8, y + 44]], '#ffffff', 0.2)
    p.use(0)
    return { area: [x, y, w, h], plate: [x + 9, y + h - 3 - text, w - 18, text - 7] }
  })

  for (const x of [66, 160, 254, 348]) {
    if (x < 300) p.swag(x, 242, x + 94, 242, 13, '#e2484a'), p.swag(x, 243, x + 94, 243, 13, '#e2484a'), p.swag(x, 244, x + 94, 244, 13, '#8e1f30')
    p.oval(x + 3, 278, 11, 3, '#571a2a'); p.oval(x, 276, 9, 3, '#c98f34'); p.each(x - 2, 240, 4, 36, (u) => ['#ffe9a0', '#e8b23c', '#c98f34', '#8a5a26'][u]); p.oval(x, 238, 4, 4, (u, v) => (u + v < 0 ? '#ffe9a0' : '#c98f34'))
  }
  // The popcorn stands in the foreground, still warm.
  p.shade(12, 292, 52, 8)
  p.each(10, 240, 44, 54, (u, v) => (v < 20 ? (u < 3 || u > 40 || v < 2 ? '#c1303a' : v < 9 - noise(u >> 2) * 4 ? '#7a4a50' : noise(u >> 1, v >> 1) > 0.5 ? '#fff6d0' : '#ffdf8c') : v < 23 ? '#ffdc8a' : u % 11 < 6 ? '#d8443c' : '#fff3d8'))
  p.rect(7, 234, 50, 6, '#c1303a'); p.rect(7, 234, 50, 1, '#f0785a'); p.rect(10, 293, 44, 2, '#4f1f30')
  return { things, ink: 'poster' }
}
