// Berlin at sunset: the landmarks, the university, the U-Bahn overhead and the train home.
import { HOMEWARD, PICTURE } from './buildings.js'
import { dither, hex, noise } from './color.js'
import { PASSER, student } from './figures.js'
import { figurePixels } from './iso.js'
import { tvTower, gate } from './landmarks.js'
import { sign } from './letters.js'
import { newPen } from './pen.js'
import { trainSide } from './train.js'

const STREET = 208
const RAIL = 236

function skyline(p) {
  p.fade(0, 0, 416, STREET, ['#4a5a9a', '#7a6fae', '#b983b0', '#ea9a92', '#ffc08a', '#ffe0a8'])
  p.oval(236, 150, 21, 21, '#fff2c4')
  for (const [x, y, w] of [[24, 34, 60], [40, 30, 30], [150, 52, 84], [176, 47, 38], [300, 26, 74], [322, 21, 34], [206, 96, 60], [104, 104, 40]]) {
    p.rect(x, y, w, 3, '#e8a0a8'); p.rect(x + 6, y - 2, w - 16, 2, '#ffd0b4'); p.rect(x + 10, y + 3, w - 14, 1, '#9a78b0')
  }
  // Far roofs, then the slabs of the eastern side with their rows of windows.
  for (let i = 0; i < 40; i++) p.rect(i * 11 - 4, 172 - noise(i, 2) * 22, 12, 40, noise(i, 3) > 0.5 ? '#b77f9c' : '#a87698')
  p.oval(256, 164, 13, 13, '#7a9a9c'); p.rect(255, 143, 2, 9, '#e8c070'); p.rect(242, 164, 28, 24, '#a07a92'); p.oval(240, 170, 5, 6, '#7a9a9c'); p.oval(272, 170, 5, 6, '#7a9a9c')
  tvTower(p, 62, 198, 0.98, { shaft: '#a08aa8', ball: '#e4c4c4', lit: '#fff0dc', mast: '#d8504a' })
  for (const [x, y, w] of [[-8, 142, 50], [76, 156, 34], [214, 160, 26]]) {
    p.each(x, y, w, STREET - y, (u, v) => (v < 2 ? '#f0c4b0' : u > w - 5 ? '#7a5f8a' : v % 7 < 4 && v > 4 && u % 6 > 1 ? (noise(u / 6 + x, v / 7) > 0.55 ? '#ffe09a' : '#6f5f8c') : '#c99aa0'))
  }
}

/** Glass and pale stone, with a dome behind and the name along the roof. */
function university(p) {
  p.oval(336, 122, 45, 40, (u, v) => (v > 0.3 ? null : Math.abs((u * 6) % 1) < 0.12 || Math.abs((v * 5) % 1) < 0.12 ? '#8a7f9c' : u + v < -0.75 ? '#fff0cc' : u + v < 0.1 ? '#c9c4d4' : '#a098b4'))
  const [x, y, w, h] = [246, 116, 160, STREET - 116]
  p.slab(x, y, w, h, ['#ead8c4', '#fff6e4', '#b89aa0'], '#54405c')
  p.slab(x - 4, y - 10, w + 8, 12, ['#fff6e4', '#ffffff', '#c9a8a4'], '#54405c')
  p.each(x + 45, y - 7, 70, 5, (u, v) => sign('FREIE UNIVERSITAT', u, v, '#2f4a80'))
  p.rect(x + 99, y - 9, 1, 1, '#2f4a80'); p.rect(x + 101, y - 9, 1, 1, '#2f4a80')
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 11; i++) {
      const [a, b] = [x + 7 + i * 13.4, y + 9 + row * 20]
      if (row === 2 && i > 3 && i < 7) continue
      const lit = noise(i, row + 20) > 0.55
      p.each(a, b, 10, 14, (u, v) => (u === 0 || v === 0 ? '#8a6f84' : u === 5 ? '#d9c4b8' : lit ? (v < 6 ? '#ffe9a8' : '#ffcf7a') : (u + v) % 9 < 3 ? '#a9a4c8' : '#6a6a9a'))
      p.rect(a - 1, b + 14, 12, 1, '#fff6e4')
    }
  }
  // The way in, under a red canopy.
  p.rect(x + 58, y + 50, 46, 4, '#c1444a'); p.rect(x + 58, y + 50, 46, 1, '#f0857a'); p.rect(x + 58, y + 54, 46, 2, '#6b3450')
  p.each(x + 62, y + 56, 38, h - 56, (u, v) => (u % 9 === 0 || u === 37 ? '#5b4a68' : v < 3 ? '#fff2c0' : (u + v) % 13 < 4 ? '#ffe9a8' : '#ffd080'))
  p.rect(x + 50, STREET - 5, 62, 3, '#d9c4b8'); p.rect(x + 46, STREET - 2, 70, 3, '#c4a8a4')
  for (const u of [20, 34, 128, 142]) { p.rect(x + u, STREET - 11, 1, 11, '#6b4a4c'); p.oval(x + u, STREET - 16, 6, 7, (a, b) => (a + b < -0.4 ? '#c9b85a' : a + b < 0.5 ? '#93984c' : '#6a7448')) }
}

function viaduct(p) {
  for (let x = 18; x < 416; x += 66) {
    p.shade(x - 2, 262, 30, 4)
    p.each(x, RAIL + 6, 8, 24, (u) => ['#7fa08c', '#5f8474', '#4a6a62', '#4a6a62', '#5f8474', '#4a6a62', '#3a5450', '#3a5450'][u])
    p.poly([[x - 9, RAIL + 6], [x + 17, RAIL + 6], [x + 8, RAIL + 14], [x, RAIL + 14]], '#4a6a62')
  }
  p.each(0, RAIL, 416, 8, (x, y) => (y === 0 ? '#c9b8a8' : y === 1 ? '#a8cbb0' : y === 7 ? '#3a5450' : y > 1 && (x + y) % 12 < 2 ? '#3f5f58' : y > 1 && (x - y + 1200) % 12 < 2 ? '#3f5f58' : '#6f9683'))
}

/** Two yellow carriages, with their front at x. */
function uBahn(put, x) {
  for (const [from, front] of [[-162, false], [-80, true]]) {
    for (let v = 0; v < 20; v++) {
      for (let u = 0; u < 79; u++) {
        if (v === 0 && (u < 2 || u > 76)) continue
        const door = u % 26 > 16
        let c = v < 2 ? '#d9d0c4' : v === 2 ? '#fff0a0' : v > 16 ? '#3f3650' : v === 14 ? '#c98a1f' : '#f7c526'
        if (v > 4 && v < 11 && u > 3 && u < 75) c = door ? (u % 26 === 17 || u % 26 === 25 || u % 26 === 21 ? '#c98a1f' : '#ffeeb8') : u % 26 > 1 && u % 26 < 15 ? (u + v) % 8 < 3 ? '#8f8ab4' : '#4a4670' : c
        if (door && v > 10 && v < 15) c = u % 26 === 17 || u % 26 === 25 || u % 26 === 21 ? '#c98a1f' : '#ffd95a'
        if (front && u > 75 && v > 3 && v < 11) c = '#4a4670'
        if (front && u > 76 && v === 12) c = '#fffbe0'
        if (v > 17 && !(u % 40 > 6 && u % 40 < 24)) continue
        put(x + from + u, RAIL - 20 + v, c)
      }
    }
  }
}

function foreground(p) {
  // The street behind the pillars, and the paving in front.
  p.fade(0, STREET, 416, 34, ['#c4a09c', '#a8868f', '#94788a'])
  p.rect(0, STREET, 416, 2, '#e8c8b4')
  for (let x = 4; x < 416; x += 26) p.rect(x, STREET + 13, 14, 2, '#f0dcc4')
  p.floor(242, (u, d, x, y) => {
    const [a, b] = [Math.floor(u / 9 + 400), Math.floor(d / 4)]
    if (b % 9 === 0 || a % 14 === 0) return '#e0c0ac'
    return noise(a, b) > 0.93 ? '#b08c90' : dither(x, y, noise(a, b)) ? '#cdaa9c' : '#c4a098'
  })
  // An advertising column, a lamp and a tree, on the right where the square is.
  p.shade(388, 296, 24, 5)
  p.each(378, 248, 22, 50, (u, v) => {
    if (v < 4 || v > 45) return u < 6 ? '#8fb09c' : u < 15 ? '#5f8474' : '#3a5450'
    const c = v < 24 ? (u < 11 ? '#e8b23c' : '#d8503f') : (u < 8 ? '#3f7fa8' : '#f4e4c8')
    return (v % 6 === 2 && u % 11 > 1 && u % 11 < 9) ? '#54405c' : u > 17 && dither(u, v, 0.5) ? '#7a5f7a' : c
  })
  p.oval(389, 247, 13, 4, '#7fa08c'); p.oval(389, 244, 7, 4, '#5f8474'); p.rect(388, 237, 2, 4, '#e8c070')
}

function homeward(p) {
  p.each(0, 294, 240, 10, (x, y) => (y < 2 ? '#fff0d4' : x % 24 === 0 ? '#a07f86' : '#cdb0a4'))
  p.rect(0, 290, 240, 4, '#54405c')
  trainSide(p, 6, 262, 222)
  for (const x of [22, 60]) p.rect(x, 246, 2, 16, '#54405c')
  p.each(14, 240, 57, 13, (u, v) => (u === 0 || v === 0 || u === 56 || v === 12 ? '#ffffff' : sign('CAMPUS', u - 23, v - 4, '#ffffff') ?? (u > 5 && u < 17 && Math.abs(v - 6) <= (u < 11 ? u - 6 : 1) ? '#ffd05e' : '#2f5d94')))
}

const PEOPLE = [[4, 262, 282, false], [1, 276, 284, true], [9, 334, 276, false], [6, 312, 299, true]]

/** `names` lists what can be pointed at: the number of each in the picture is its place, from 1. */
export function newCity() {
  const p = newPen(PICTURE.w, PICTURE.h, '#000000')
  skyline(p)
  gate(p, 100, 122, STREET)
  p.use(1); university(p); p.use(0)
  foreground(p)
  viaduct(p)
  p.use(2); homeward(p); p.use(0)

  const { w, h, px } = p
  const life = (t, frame) => {
    const put = (x, y, c) => { x = Math.round(x); if (x >= 0 && x < w && y >= 0 && y < h) frame[y * w + x] = hex(c) }
    uBahn(put, 232 + ((t * 46) % 600 > 190 ? ((t * 46) % 600) - 600 : (t * 46) % 600))
    PEOPLE.forEach(([n, x, y, flip]) => {
      const who = student(n)
      const map = PASSER.map((r) => (flip ? [...r].reverse().join('') : r))
      for (let i = 0; i < 16; i++) for (const j of [0, 1]) put(x - 3 + i + j, y + j, '#94747c')
      figurePixels(map, x, y, (sx, sy, letter) => put(sx, sy, letter === 'k' ? '#3a2a34' : who.colours[letter]))
    })
  }
  return { w, h, px, id: p.id, names: ['berlin', HOMEWARD.id], life }
}
