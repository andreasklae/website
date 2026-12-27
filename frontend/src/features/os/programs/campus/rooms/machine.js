// The aisle between the servers: cold light, warm dust, and cables overhead.
import { dither, noise } from '../color.js'
import { spread } from './layout.js'

const CABLES = ['#e2622f', '#f0a03a', '#3a9ac0', '#59c08a', '#d9d3e0']

export function machine(p, n) {
  p.fade(0, 0, 416, 212, ['#1a2238', '#232f4d', '#2c3d61', '#35496f'])
  p.each(0, 0, 416, 212, (x, y) => (x % 52 === 0 ? '#1a2238' : x % 52 === 1 ? '#40557d' : y % 70 === 69 ? '#1f2a46' : null))
  // Rows that go on into the dark behind.
  for (let i = 0; i < 12; i++) p.each(6 + i * 34, 78, 30, 134, (u, v) => (u === 0 || u === 29 || v === 0 ? '#141b2f' : v % 7 === 3 && u > 4 && u < 25 && noise(u + i * 40, v) > 0.76 ? ['#3f9a7a', '#c98f3a', '#3a86a8'][(u + v) % 3] : v % 7 === 0 ? '#1a2440' : '#1f2b4a'))
  p.floor(212, (u, d, x, y) => {
    const [a, b] = [((u % 40) + 40) % 40, d % 18]
    if (a < 1 || b < 0.8) return '#4a5a80'
    if (Math.floor(u / 40 + 100) % 3 === 0 && a > 6 && a < 34 && b > 3 && b < 15) return Math.floor(a / 2) % 2 && Math.floor(b) % 3 ? '#3f4d72' : '#8b9cc0'
    return dither(x, y, 0.3) ? '#8495ba' : '#7788ae'
  })

  const things = spread(n, { x: 14, y: 62, w: 388, h: 176, gap: 12, max: 92 }).map(({ x, y, w, h }, i) => {
    // Its cables hang down from the tray, unless there is another machine in between.
    if (y < 100) for (let k = 0; k < 5; k++) p.swag(x + 12 + k * 7, 34, x + 16 + k * 5, y + 2, 1, CABLES[(k + i) % 5])
    p.use(i + 1)
    p.shade(x + 5, y + h - 2, w + 6, 8, [0.6, 0.6, 0.75])
    p.slab(x, y, w, h, ['#3b4666', '#8fa0c8', '#1f2742'], '#0e1424')
    p.each(x + 5, y + 5, w - 10, h - 11, () => '#121930')
    // A screen in the door says what runs here.
    p.slab(x + 5, y + 5, w - 10, 62, ['#0f2a33', '#8fa0c8', '#5a6a94'])
    p.each(x + 6, y + 6, w - 12, 60, (u, v) => (v % 3 === 2 ? '#0c222b' : null))
    for (let row = y + 71, k = 0; row + 11 < y + h - 5; row += 12, k++) {
      p.slab(x + 7, row, w - 14, 10, [k % 3 === 1 ? '#4d5b82' : '#414e72', '#7f90b8', '#28324f'])
      if (k % 3 === 1) for (let u = 0; u < w - 34; u += 9) { p.rect(x + 10 + u, row + 2, 7, 6, '#1f2946'); p.rect(x + 11 + u, row + 3, 5, 1, '#5a6a94') }
      else p.each(x + 10, row + 3, w - 36, 5, (u, v) => (u % 3 < 2 && v % 2 === 0 ? '#1f2946' : null))
      for (let l = 0; l < 3; l++) p.rect(x + w - 22 + l * 4, row + 4, 2, 2, noise(l + k * 3, i) > 0.65 ? '#ffb84d' : noise(k, l + i) > 0.25 ? '#59e08a' : '#5fd4ff')
    }
    p.rect(x + 3, y + h, 8, 4, '#0e1424'); p.rect(x + w - 11, y + h, 8, 4, '#0e1424')
    p.use(0)
    return { area: [x, y, w, h + 3], plate: [x + 8, y + 8, w - 16, 56] }
  })
  // Light tubes and the tray that carries everything.
  for (const x of [40, 172, 304]) { p.beam([[x, 27], [x + 72, 27], [x + 100, 70], [x - 28, 70]], '#bfe4ff', 0.13); p.rect(x, 20, 72, 5, '#eaf6ff'); p.rect(x, 25, 72, 2, '#9fc4e4'); p.rect(x - 3, 18, 78, 3, '#5a6a94') }
  p.each(0, 30, 416, 7, (x, y) => (y === 0 || y === 6 ? '#a9b4cf' : x % 14 < 2 ? '#7f8caf' : CABLES[y - 1]))
  // A console on wheels, left where it was last used.
  p.shade(330, 292, 62, 7, [0.6, 0.6, 0.75])
  p.slab(336, 252, 46, 28, ['#c9ccd6', '#ffffff', '#8089a4'], '#0e1424'); p.rect(340, 256, 38, 20, '#0f2a33')
  for (const [i, w] of [18, 27, 12, 22].entries()) p.rect(343, 259 + i * 4, w, 1, i === 2 ? '#ffb84d' : '#59e08a')
  p.rect(356, 280, 6, 8, '#5a6a94'); p.slab(332, 287, 54, 5, ['#a9b4cf', '#ffffff', '#5a6a94'], '#0e1424')
  p.oval(338, 296, 3, 3, '#0e1424'); p.oval(380, 296, 3, 3, '#0e1424')
  p.slab(24, 270, 40, 24, ['#d98b45', '#ffc07a', '#a4602a'], '#0e1424'); p.rect(38, 265, 12, 5, '#5a3a20'); p.rect(40, 267, 8, 3, '#7788ae'); p.rect(24, 280, 40, 2, '#a4602a'); p.rect(41, 278, 6, 6, '#ffe9a0')
  p.swag(64, 284, 130, 300, 5, '#e2622f'); p.swag(64, 285, 130, 301, 5, '#a4402a')
  return { things, ink: 'server' }
}
