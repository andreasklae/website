// The top of the tower, behind the clock: works above, blackboards below.
import { noise } from '../color.js'
import { spread } from './layout.js'

function gear(p, x, y, r, teeth, c, dark) {
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    p.rect(x + Math.cos(a) * r - 2, y + Math.sin(a) * r - 2, 5, 5, dark)
    p.rect(x + Math.cos(a) * r - 2, y + Math.sin(a) * r - 2, 4, 4, c)
  }
  p.ring(x, y, r, 5, c); p.ring(x, y, r, 1, dark); p.ring(x, y, 4, 4, c)
  for (let i = 0; i < 4; i++) p.line(x, y, x + Math.cos(i * 1.57 + 0.4) * (r - 3), y + Math.sin(i * 1.57 + 0.4) * (r - 3), c, 2)
  p.ring(x, y, 2, 2, dark)
}

/** What is chalked under the name: a tree, some tables, a network. */
const CHALK = [
  (p, x, y, w) => {
    const at = [[0.5, 4], [0.27, 18], [0.73, 18], [0.14, 32], [0.4, 32], [0.62, 32], [0.86, 32]].map(([a, b]) => [x + a * w, y + b])
    for (const [a, b] of [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]) p.line(...at[a], ...at[b], '#cfe0d2')
    at.forEach(([a, b], i) => { p.oval(a, b, 5, 5, '#f4f0dc'); p.oval(a, b, 3.5, 3.5, i === 0 || i === 2 || i === 5 ? '#e8b23c' : '#2f5a50') })
  },
  (p, x, y, w) => {
    for (const [a, c] of [[0.04, '#f4f0dc'], [0.62, '#ffd98a']]) {
      p.each(x + a * w, y + 6, 36, 27, (u, v) => (u === 0 || v === 0 || u === 35 || v === 26 || v === 8 || (v > 8 && u === 12) ? c : v === 4 && u > 6 && u < 28 ? c : v > 10 && v % 5 === 2 && u > 2 && u < 31 && u !== 13 && u !== 11 ? '#a9c4b4' : null))
    }
    p.line(x + 0.04 * w + 36, y + 20, x + 0.62 * w, y + 20, '#ff9aac'); p.line(x + 0.04 * w + 41, y + 16, x + 0.04 * w + 37, y + 20, '#ff9aac'); p.line(x + 0.04 * w + 41, y + 24, x + 0.04 * w + 37, y + 20, '#ff9aac')
  },
  (p, x, y, w) => {
    const layers = [[0.12, 3], [0.38, 4], [0.64, 4], [0.9, 2]].map(([a, n]) => Array.from({ length: n }, (_, i) => [x + a * w, y + 19 + (i - (n - 1) / 2) * 10]))
    layers.slice(1).forEach((to, i) => layers[i].forEach((a) => to.forEach((b) => p.line(...a, ...b, '#5f8a7c'))))
    layers.flat().forEach(([a, b], i) => { p.oval(a, b, 3.5, 3.5, i % 4 === 1 ? '#ff9aac' : '#f4f0dc') })
  },
]

export function tower(p, n) {
  p.each(0, 0, 416, 214, (x, y) => {
    const row = Math.floor(y / 11)
    const u = x + (row % 2) * 13
    if (y % 11 === 10 || u % 26 === 25) return '#8d6650'
    if (y % 11 === 0) return '#d3a87c'
    return noise(Math.floor(u / 26), row) > 0.6 ? '#b98a66' : '#c49672'
  })
  // The clock from the inside, so the hours run the other way.
  const [cx, cy, r] = [208, 65, 47]
  p.oval(cx + 3, cy + 4, r + 5, r + 5, '#7a5644'); p.oval(cx, cy, r + 4, r + 4, '#6b4a3c'); p.ring(cx, cy, r + 3, 2, '#d9a441')
  p.oval(cx, cy, r, r, (a, b) => (a + b < -0.7 ? '#fffbe8' : a + b < 0.5 ? '#fff0c2' : '#fbdc98'))
  for (let i = 0; i < 12; i++) {
    const [a, b] = [Math.sin(i * Math.PI / 6), -Math.cos(i * Math.PI / 6)]
    p.line(cx + a * (r - 11), cy + b * (r - 11), cx + a * (r - 4), cy + b * (r - 4), '#6b4a3c', i % 3 ? 2 : 4)
  }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + 0.39; p.line(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r, '#d9b878') }
  p.line(cx, cy, cx - 20, cy - 16, '#4a2f2c', 4); p.line(cx, cy, cx + 6, cy - 34, '#4a2f2c', 3); p.oval(cx, cy, 5, 5, '#d9a441')
  for (const x of [0, 392]) p.each(x, 0, 24, 214, (u, v) => (u === 0 || u === 23 ? '#4f3028' : v % 40 > 36 ? '#6b4030' : (u * 3 + (v >> 3)) % 11 < 2 ? '#7d4a30' : '#8f5838'))
  p.rect(0, 0, 416, 10, '#7d4a30'); p.rect(0, 10, 416, 2, '#4f3028')
  gear(p, 88, 52, 30, 16, '#d9a441', '#8a5a26'); gear(p, 126, 24, 15, 9, '#c4785a', '#7a3f33'); gear(p, 330, 46, 26, 14, '#c4785a', '#7a3f33'); gear(p, 296, 18, 15, 9, '#d9a441', '#8a5a26')
  p.rect(354, 46, 2, 48, '#8a5a26'); p.oval(355, 98, 8, 8, '#d9a441'); p.oval(352, 95, 3, 3, '#ffe9a0')
  p.floor(214, (u, d) => {
    const plank = Math.floor(d / 9)
    return Math.floor(u + plank * 47) % 90 < 1.5 ? '#6b4030' : ['#a4673c', '#98603a', '#b07244'][Math.floor(noise(plank, Math.floor((u + plank * 47) / 90)) * 3)]
  })
  p.beam([[160, 122], [256, 122], [330, 304], [110, 304]], '#ffe9a8', 0.22)

  const things = spread(n, { x: 28, y: 122, w: 360, h: 128, gap: 12, max: 116 }).map(({ x, y, w, h }, i) => {
    p.use(i + 1)
    const foot = y + h
    p.shade(x + 2, foot + 14, w + 4, 6)
    p.rect(x + 8, y + 10, 4, h + 4, '#7d4a30'); p.rect(x + w - 12, y + 10, 4, h + 4, '#7d4a30')
    p.rect(x + 2, foot + 12, 16, 3, '#5b3a30'); p.rect(x + w - 18, foot + 12, 16, 3, '#5b3a30')
    p.oval(x + 4, foot + 16, 2.5, 2.5, '#3a2a2c'); p.oval(x + w - 4, foot + 16, 2.5, 2.5, '#3a2a2c')
    p.slab(x, y, w, h, ['#a4673c', '#e0a870', '#6b4030'], '#3a2428')
    p.each(x + 5, y + 5, w - 10, h - 12, (u, v) => (noise((u + v) >> 3, v >> 2) > 0.8 ? '#315f54' : '#2b574c'))
    p.rect(x + 5, y + 5, w - 10, 2, '#1f443c')
    p.slab(x + 4, foot - 8, w - 8, 4, ['#c98d55', '#f0c088', '#8a5a36'])
    p.rect(x + 14, foot - 10, 8, 2, '#fffaf0'); p.rect(x + 26, foot - 10, 5, 2, '#ffd98a'); p.rect(x + w - 26, foot - 12, 14, 4, '#d8705a')
    if (h > 100) CHALK[i % 3](p, x + 9, foot - 53, w - 18)
    p.use(0)
    return { area: [x, y, w, h], plate: [x + 8, y + 9, w - 16, h > 100 ? h - 66 : h - 22] }
  })
  // Books sorted by height, of course.
  for (let i = 0; i < 9; i++) {
    const high = 10 + i * 3
    p.slab(292 + i * 9, 294 - high, 8, high, [['#c1503e', '#e88d74', '#8e2f33'], ['#2f6d6a', '#5fa597', '#1f4a4a'], ['#e0a93f', '#ffdc8a', '#a4702a'], ['#4c5a8d', '#7f8fc0', '#2f3a63']][i % 4], '#3a2428')
    p.rect(294 + i * 9, 298 - high, 4, 1, '#fff0c2')
  }
  p.rect(284, 294, 96, 4, '#6b4030')
  return { things, ink: 'chalk' }
}
