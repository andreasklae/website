// A seminar room with the city in its windows at dusk, and two great blackboards.
import { noise } from '../color.js'
import { tvTower } from '../landmarks.js'
import { spread } from './layout.js'

/** A flow through a graph, from s to t, and a molecule read as one. */
const DRAWINGS = [
  (p, x, y, w) => {
    const at = [[0.07, 20], [0.33, 6], [0.33, 34], [0.65, 6], [0.65, 34], [0.93, 20]].map(([a, b]) => [x + a * w, y + b])
    const flow = [[0, 1, 1], [0, 2, 0], [1, 3, 1], [2, 4, 0], [1, 4, 0], [2, 1, 0], [3, 5, 1], [4, 5, 0], [4, 3, 0]]
    for (const [a, b, full] of flow) p.line(...at[a], ...at[b], full ? '#ffd766' : '#b9d0c4', full ? 2 : 1)
    at.forEach(([a, b], i) => { p.oval(a, b, 6, 6, '#f4f0dc'); p.oval(a, b, 4, 4, i === 0 || i === 5 ? '#e2574a' : '#2b574c') })
  },
  (p, x, y, w) => {
    const hexagon = (cx, cy) => [0, 1, 2, 3, 4, 5].map((i) => [cx + Math.sin(i * 1.047) * 15, cy - Math.cos(i * 1.047) * 15])
    const [a, b] = [hexagon(x + w * 0.3, y + 21), hexagon(x + w * 0.3 + 26, y + 21)]
    for (const ring of [a, b]) ring.forEach((q, i) => p.line(...q, ...ring[(i + 1) % 6], '#f4f0dc'))
    p.line(...b[1], x + w * 0.78, y + 6, '#f4f0dc'); p.line(...b[2], x + w * 0.8, y + 36, '#f4f0dc'); p.line(x + w * 0.78, y + 6, x + w * 0.93, y + 16, '#f4f0dc'); p.line(...a[5], x + w * 0.06, y + 8, '#f4f0dc')
    const dots = [...a, ...b, [x + w * 0.78, y + 6], [x + w * 0.8, y + 36], [x + w * 0.93, y + 16], [x + w * 0.06, y + 8]]
    dots.forEach(([u, v], i) => p.oval(u, v, 3.6, 3.6, ['#ff9aac', '#ffd766', '#8fd8e4'][(i * 5) % 3]))
  },
]

export function berlin(p, n) {
  p.fade(0, 0, 416, 210, ['#ece4d6', '#e2d6c6', '#d4c4b8'])
  // Windows all along, with the sun gone down behind the city.
  p.rect(0, 18, 416, 84, '#4a4555')
  p.fade(0, 21, 416, 78, ['#3b3f78', '#6a5590', '#b06a90', '#ec8f76', '#ffc27a'])
  p.within(0, 21, 416, 80, () => tvTower(p, 401, 104, 0.43, { shaft: '#8d7a9c', ball: '#d9a0a0', lit: '#ffe0b0', mast: '#c1505a' }))
  for (let i = 0; i < 30; i++) {
    const [x, w, high] = [i * 14 - 3, 13 + Math.floor(noise(i) * 9), 14 + Math.floor(noise(i, 4) * 22)]
    p.each(x, 99 - high, w, high, (u, v) => (v % 4 === 2 && u % 4 === 1 && noise(u + i * 9, v) > 0.45 ? '#ffd98a' : noise(i, 7) > 0.5 ? '#40386a' : '#4a4075'))
  }
  for (let x = 0; x <= 416; x += 52) { p.rect(x - 2, 18, 4, 84, '#5b5468'); p.rect(x - 2, 18, 1, 84, '#8d8498') }
  p.rect(0, 100, 416, 5, '#f4ebda'); p.rect(0, 105, 416, 2, '#a89a98')
  p.rect(0, 14, 416, 4, '#c9bcb0')
  p.rect(0, 202, 416, 8, '#8d7f8a')
  p.floor(210, (u, d) => {
    const [a, b] = [Math.floor(u / 15), Math.floor(d / 7)]
    return Math.floor((a + b) / 2) % 2 ? '#a9714a' : noise(a, b) > 0.5 ? '#b87f55' : '#c08a5e'
  })
  p.beam([[0, 210], [416, 210], [380, 250], [30, 250]], '#ffb98a', 0.12)

  const things = spread(n, { x: 22, y: 60, w: 362, h: 156, gap: 20, max: 171 }).map(({ x, y, w, h }, i) => {
    p.use(i + 1)
    // It slides up and down between two rails.
    for (const u of [x - 5, x + w + 1]) { p.rect(u, y - 14, 4, h + 30, '#a9a4b0'); p.rect(u, y - 14, 1, h + 30, '#eeeaf0'); p.rect(u - 2, y + h + 14, 8, 3, '#5b5468') }
    p.shade(x + 4, y + 5, w, h)
    p.slab(x, y, w, h, ['#b8804f', '#ecc08a', '#7a4f34'], '#3a2a30')
    p.each(x + 5, y + 5, w - 10, h - 12, (u, v) => (noise((u + v * 2) >> 4, v >> 2) > 0.78 ? '#34665a' : '#2d5a50'))
    p.rect(x + 5, y + 5, w - 10, 2, '#1f443c')
    p.slab(x + 3, y + h - 7, w - 6, 5, ['#c9c4cc', '#ffffff', '#8d8498'])
    p.rect(x + 12, y + h - 9, 9, 2, '#fffaf0'); p.rect(x + 25, y + h - 9, 6, 2, '#ffd766'); p.rect(x + w - 32, y + h - 12, 17, 5, '#f7c23c'); p.rect(x + w - 32, y + h - 9, 17, 2, '#c98f34')
    if (h > 120) DRAWINGS[i % 2](p, x + 14, y + h - 62, w - 28)
    p.use(0)
    return { area: [x, y, w, h], plate: [x + 9, y + 10, w - 18, h > 120 ? h - 82 : h - 24] }
  })
  // Two rows of tables, seen from the back of the room.
  for (const [y, size] of [[246, 1], [280, 1.35]]) {
    for (let i = 0; i < 4; i++) {
      const [w, x] = [82 * size, 208 + (i - 2) * 94 * size + 6]
      p.shade(x + 3, y + 26 * size, w, 7 * size)
      p.slab(x, y, w, 6 * size, ['#e9c896', '#fff0cc', '#c49a68'], '#4a3438')
      p.rect(x + 5, y + 7 * size, 3 * size, 18 * size, '#5b5468'); p.rect(x + w - 8, y + 7 * size, 3 * size, 18 * size, '#5b5468')
      for (const k of [0.14, 0.56]) { p.slab(x + w * k, y + 9 * size, 24 * size, 12 * size, ['#3f7a8a', '#7fb8c4', '#2a5563'], '#2a2438'); p.rect(x + w * k + 10 * size, y + 21 * size, 3, 9 * size, '#5b5468') }
    }
  }
  return { things, ink: 'chalk' }
}
