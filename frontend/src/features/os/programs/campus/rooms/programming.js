// A computer lab in the evening: big screens in a row on a long desk.
import { noise } from '../color.js'
import { spread } from './layout.js'

const BEIGE = ['#d9cfb8', '#f4ecd8', '#a89a86']

const CODE = [
  [[0, 30, '#f28f6b'], [6, 22, '#7fd1c0'], [6, 40, '#8d93c0'], [12, 26, '#ffd05e'], [6, 14, '#7fd1c0']],
  [[0, 44, '#ffd05e'], [6, 30, '#8d93c0'], [6, 36, '#7fd1c0'], [0, 4, '#ffd05e'], [0, 24, '#f28f6b']],
  [[0, 20, '#7fd1c0'], [6, 38, '#f28f6b'], [12, 30, '#ffd05e'], [12, 22, '#8d93c0'], [6, 8, '#f28f6b']],
  [[0, 36, '#8d93c0'], [6, 26, '#ffd05e'], [6, 42, '#7fd1c0'], [12, 18, '#f28f6b'], [0, 6, '#8d93c0']],
]

function mug(p, x, y, c) {
  p.rect(x, y, 7, 8, c); p.rect(x, y, 7, 1, '#fff6dc'); p.rect(x + 7, y + 2, 2, 4, c);
}

export function programming(p, n) {
  // The wall, with the evening in two tall windows.
  p.each(0, 0, 416, 214, (x, y) => (y % 7 === 6 || (x + (Math.floor(y / 7) % 2) * 8) % 16 === 15 ? '#39415f' : noise(Math.floor((x + (Math.floor(y / 7) % 2) * 8) / 16), Math.floor(y / 7)) > 0.7 ? '#4a5478' : '#434c6d'))
  for (const x of [22, 318]) {
    p.slab(x, 22, 76, 62, ['#d9d3e0', '#ffffff', '#8f8aa3'], '#262b44')
    p.fade(x + 4, 26, 68, 54, ['#4d4a86', '#8a5c94', '#d97f7f', '#f7b36b', '#ffd98a'])
    p.each(x + 4, 58, 68, 22, (u, v) => (v > 14 - Math.floor(noise(Math.floor(u / 9), x) * 13) ? (noise(u, v) > 0.94 ? '#ffd98a' : '#2f3157') : null))
    p.rect(x + 37, 26, 2, 54, '#d9d3e0'); p.rect(x + 4, 50, 68, 2, '#d9d3e0')
    p.beam([[x + 4, 86], [x + 72, 86], [x + 96, 214], [x + 14, 214]], '#ffb070', 0.1)
  }
  // Classes on the whiteboard.
  p.slab(122, 20, 172, 62, ['#f7f4ea', '#ffffff', '#cfc8c4'], '#262b44')
  p.rect(122, 82, 172, 3, '#a9a2b4')
  const box = (x, y, w, c) => { p.rect(x, y, w, 15, c); p.rect(x + 1, y + 1, w - 2, 13, '#f7f4ea'); p.rect(x, y + 5, w, 1, c); p.rect(x + 4, y + 2, w - 9, 2, c); p.rect(x + 3, y + 8, w - 11, 1, '#8d93ab'); p.rect(x + 3, y + 11, w - 15, 1, '#8d93ab') }
  box(190, 26, 38, '#2f5d94'); box(146, 58, 36, '#c1503e'); box(191, 58, 36, '#c1503e'); box(237, 58, 36, '#3f8a62')
  p.line(209, 42, 209, 57, '#3a3f5a'); p.line(164, 50, 255, 50, '#3a3f5a'); p.line(164, 50, 164, 57, '#3a3f5a'); p.line(255, 50, 255, 57, '#3a3f5a')
  p.poly([[209, 41], [204, 47], [214, 47]], '#3a3f5a')
  for (const [i, c] of ['#c1503e', '#2f5d94', '#3f8a62'].entries()) p.rect(250 + i * 10, 80, 8, 2, c)

  // Floor and desk.
  p.rect(0, 206, 416, 8, '#2b304a')
  p.floor(214, (u, d, x, y) => ((Math.floor(u / 34) + Math.floor(d / 13)) % 2 ? '#5c5670' : y > 262 ? '#6a6280' : '#655e7a'))
  p.shade(0, 238, 416, 30, [0.6, 0.55, 0.72])
  p.each(0, 196, 416, 16, (x, y) => (y < 2 ? '#f0bf86' : noise(Math.floor(x / 23), y >> 1) > 0.6 ? '#c98d55' : '#d69a60'))
  p.rect(0, 212, 416, 10, '#9a643e'); p.rect(0, 221, 416, 1, '#5b3a30')
  for (const x of [8, 136, 272, 398]) { p.rect(x, 222, 10, 42, '#7d4f35'); p.rect(x, 222, 2, 42, '#a9704a') }

  const things = spread(n, { x: 12, y: 92, w: 392, h: 108, gap: 10, max: 96, below: 20 }).map(({ x, y, w, h }, i) => {
    p.use(i + 1)
    const foot = y + h
    p.shade(x + 6, foot - 1, w, 5)
    p.slab(x + w / 2 - 20, foot - 9, 40, 9, BEIGE, '#4a4250')
    p.slab(x + w / 2 - 12, foot - 16, 24, 8, ['#a89a86', '#c4b8a2', '#8d8070'], '#4a4250')
    p.slab(x, y, w, h - 15, BEIGE, '#4a4250')
    p.rect(x + 5, y + 5, w - 10, h - 29, '#6f6672'); p.rect(x + 6, y + 6, w - 12, h - 31, '#171d33')
    p.each(x + 6, y + 6, w - 12, h - 31, (u, v) => (v % 3 === 2 ? '#131828' : null))
    p.beam([[x + 6, y + 6], [x + 26, y + 6], [x + 6, y + 40]], '#7fb0d0', 0.12)
    p.rect(x + w - 14, foot - 21, 6, 2, '#5fd06f'); p.rect(x + 6, foot - 21, 16, 1, '#a89a86')
    // A few lines of whatever is being written.
    if (h > 80) CODE[i % 4].forEach(([into, long, c], k) => { p.rect(x + 11 + into, y + h - 49 + k * 4, Math.min(long, w - 24 - into), 2, c) })
    p.rect(x + 11, y + h - 29, 5, 2, '#fff6dc')
    // The keyboard in front of it.
    p.slab(x + 8, foot + 5, w - 26, 9, BEIGE, '#4a4250')
    p.each(x + 10, foot + 7, w - 30, 5, (u, v) => (u % 4 < 3 && v % 2 === 0 ? '#fffaf0' : '#a89a86'))
    p.slab(x + w - 13, foot + 6, 7, 8, BEIGE, '#4a4250')
    p.use(0)
    return { area: [x, y, w, h + 14], plate: [x + 9, y + 9, w - 18, h > 80 ? h - 60 : h - 34] }
  })
  for (const [x, c] of [[70, '#3a4a78'], [208, '#7a3a48'], [344, '#3a6a62']]) {
    p.oval(x, 288, 24, 4, '#3c3652')
    p.rect(x - 2, 268, 4, 18, '#2a2740'); p.line(x - 16, 288, x + 16, 288, '#2a2740', 3)
    p.slab(x - 19, 258, 38, 11, [c, '#8d93c0', '#262b44'], '#1f1c33')
    p.slab(x - 16, 226, 32, 26, [c, '#8d93c0', '#262b44'], '#1f1c33'); p.rect(x - 2, 252, 4, 7, '#2a2740')
  }
  mug(p, 4, 188, '#c1503e')
  return { things, ink: 'screen' }
}
