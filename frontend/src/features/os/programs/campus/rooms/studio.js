// A loft with a glass wall, and boards on easels full of paper.
import { noise } from '../color.js'
import { spread } from './layout.js'

const NOTES = ['#ffd84d', '#ff9aac', '#8fd8e4', '#bfe483', '#ffb566']
const CORK = ['#cf9a63', '#c48d57', '#d9a870']

function plant(p, x, y, size) {
  for (let i = -4; i <= 4; i++) {
    const [tx, ty] = [x + i * size * 0.24, y - size * (1.1 - Math.abs(i) * 0.16)]
    p.line(x, y, tx, ty, '#3f7a54', 2)
    p.oval(tx, ty, size * 0.16, size * 0.24, i < 1 ? '#6fae62' : '#4d8a58')
  }
  p.poly([[x - size * 0.3, y], [x + size * 0.3, y], [x + size * 0.22, y + size * 0.5], [x - size * 0.22, y + size * 0.5]], '#d8705a')
  p.rect(x - size * 0.34, y - 1, size * 0.68, 3, '#f0937a')
}

export function studio(p, n) {
  p.fade(0, 0, 416, 210, ['#fff6e2', '#f6e8d0', '#efdcc0'])
  // Slanting skylights, as on the roof outside.
  for (let i = 0; i < 4; i++) {
    const x = i * 108 - 14
    p.poly([[x, 28], [x + 88, 6], [x + 108, 28]], '#fffaf0')
    p.poly([[x + 10, 26], [x + 86, 8], [x + 86, 26]], '#a9d8dc')
    p.poly([[x + 40, 26], [x + 60, 14], [x + 74, 11], [x + 56, 26]], '#d3eee4')
    p.rect(x, 28, 109, 3, '#c98d55')
  }
  p.fade(8, 38, 400, 134, ['#8fcbd6', '#b4dfdc', '#e2f0d8', '#fbe9b8'])
  const hill = (x) => 128 + Math.sin(x * 0.021) * 12 + Math.sin(x * 0.053 + 1) * 5
  p.each(8, 38, 400, 134, (x, y) => (y + 38 > hill(x) + 18 ? '#9fb65a' : y + 38 > hill(x) ? '#7fa86a' : null))
  for (let i = 0; i < 11; i++) {
    const [x, r] = [20 + i * 39 + noise(i) * 12, 9 + noise(i, 2) * 6]
    p.rect(x - 1, 150, 2, 22, '#7d5642')
    p.oval(x, 146, r, r * 1.1, (a, b) => (a + b < -0.5 ? ['#ffdc6e', '#f7a35c', '#a8bd58'][i % 3] : a + b < 0.6 ? ['#f2b843', '#e07a40', '#7f9f49'][i % 3] : ['#d99433', '#bd5836', '#5f8344'][i % 3]))
  }
  for (let x = 8; x <= 408; x += 50) { p.rect(x - 2, 36, 4, 138, '#fffaf0'); p.rect(x + 2, 38, 1, 134, '#c9b8a0') }
  p.rect(6, 100, 404, 3, '#fffaf0'); p.rect(6, 103, 404, 1, '#c9b8a0'); p.rect(4, 172, 408, 6, '#fffaf0'); p.rect(4, 178, 408, 2, '#c9a77c')
  for (let i = 0; i < 26; i++) {
    const [x, y] = [14 + Math.floor(noise(i, 5) * 384), 42 + Math.floor(noise(i, 9) * 38)]
    p.rect(x, y, 8, 8, NOTES[i % 5]); p.rect(x, y + 7, 8, 1, '#c98d55'); p.rect(x + 1, y + 2, 5, 1, '#8a6a50'); p.rect(x + 1, y + 4, 4, 1, '#8a6a50')
  }
  p.floor(210, (u, d, x, y) => {
    const plank = Math.floor(u / 17)
    if (Math.abs(u / 17 - plank) < 0.06) return '#b98554'
    return ['#e3b57c', '#dcab70', '#e9bf8a'][Math.floor(noise(plank, Math.floor(d / 24 + plank * 0.4)) * 3)]
  })
  for (let i = 0; i < 4; i++) p.beam([[30 + i * 100, 212], [72 + i * 100, 212], [112 + i * 110, 304], [52 + i * 110, 304]], '#fff3c4', 0.35)

  const things = spread(n, { x: 8, y: 62, w: 400, h: 150, gap: 7, max: 92 }).map(({ x, y, w, h }, i) => {
    p.use(i + 1)
    const foot = y + h + 20
    p.line(x + 8, y - 4, x + 2, foot, '#8a5a36', 3); p.line(x + w - 8, y - 4, x + w - 2, foot, '#8a5a36', 3)
    p.shade(x - 2, foot - 2, 12, 4); p.shade(x + w - 6, foot - 2, 12, 4)
    p.slab(x, y, w, h - 8, ['#a4673c', '#d99a63', '#7d4a30'], '#4f3028')
    p.each(x + 4, y + 4, w - 8, h - 16, (u, v) => CORK[Math.floor(noise(u + x, v) * 3)])
    p.slab(x - 2, y + h - 9, w + 4, 4, ['#c98d55', '#e6b47c', '#8a5a36'], '#4f3028')
    // Its name on the big sheet, and what people said about it on the small ones.
    const sheet = Math.min(62, h - 28)
    p.shade(x + 9, y + 12, w - 14, sheet)
    p.slab(x + 7, y + 10, w - 14, sheet, ['#fffdf4', '#ffffff', '#e2d8c4'])
    p.oval(x + w / 2, y + 10, 2.5, 2.5, '#d8443c'); p.dot(x + w / 2 - 1, y + 9, '#ffb0a4')
    const across = Math.floor((w - 14) / 16)
    for (let k = 0; k < across * 3; k++) {
      const [a, b] = [x + 8 + (k % across) * 16 + Math.floor(noise(k, i) * 3), y + 78 + Math.floor(k / across) * 18 + Math.floor(noise(i, k) * 3)]
      if (b + 14 > y + h - 11 || noise(k + 3, i * 5) > 0.86) continue
      p.shade(a + 1, b + 1, 13, 13); p.rect(a, b, 13, 13, NOTES[(k + i * 2 + Math.floor(k / across)) % 5])
      if (noise(k, i + 9) > 0.3) for (let l = 0; l < 3; l++) p.rect(a + 2, b + 3 + l * 3, 5 + Math.floor(noise(k, l) * 5), 1, '#7a5a50')
      else { p.ring(a + 6, b + 6, 4, 1.2, '#7a5a50'); p.rect(a + 5, b + 6, 3, 1, '#7a5a50') }
    }
    p.use(0)
    return { area: [x, y - 4, w, h], plate: [x + 9, y + 14, w - 18, sheet - 6] }
  })

  // The table in front, with paper, a phone made of card, and pens.
  p.shade(70, 292, 300, 12)
  p.poly([[78, 262], [338, 262], [360, 282], [56, 282]], (x, y) => (y === 262 ? '#ffffff' : '#f6efe0'))
  p.rect(56, 282, 305, 5, '#d9c8ac'); p.rect(64, 287, 6, 17, '#c98d55'); p.rect(346, 287, 6, 17, '#c98d55')
  p.poly([[110, 266], [156, 266], [154, 278], [102, 278]], '#ffffff'); p.line(112, 270, 146, 270, '#8d93ab'); p.line(110, 274, 134, 274, '#8d93ab')
  p.slab(176, 256, 16, 24, ['#6b4a5c', '#8d6a7c', '#4a3040'], '#3a2430'); p.rect(178, 259, 12, 16, '#c6e4da'); p.rect(180, 261, 8, 3, '#ff9aac'); p.rect(180, 266, 8, 2, '#5f9ea6'); p.rect(180, 270, 5, 2, '#5f9ea6')
  p.rect(206, 270, 14, 9, '#ffd84d'); p.rect(210, 268, 14, 9, '#ff9aac'); p.rect(214, 266, 14, 9, '#8fd8e4')
  p.rect(254, 264, 12, 14, '#5fa597'); p.rect(254, 264, 12, 2, '#8fd0c0')
  for (const [i, c] of ['#d8443c', '#ffd05e', '#2f5d94', '#3f8a62'].entries()) p.line(256 + i * 3, 264, 254 + i * 4, 252 - (i % 2) * 3, c, 2)
  p.line(286, 276, 314, 268, '#f7c23c', 3); p.line(314, 268, 317, 267, '#5b3a30', 2)
  plant(p, 24, 270, 30); plant(p, 392, 268, 34)
  return { things, ink: 'paper' }
}
