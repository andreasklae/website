// What one knows Berlin by.

/** The TV tower, its foot at x, y; `k` is how large. */
export function tvTower(p, x, y, k, { shaft, ball, lit, mast }) {
  const top = y - 190 * k
  p.poly([[x - 5 * k, y], [x - 2.4 * k, top + 62 * k], [x + 2.4 * k, top + 62 * k], [x + 6 * k, y]], (u) => (u < x - k ? lit : shaft))
  p.rect(x - 1 * k, top + 16 * k, Math.max(1, 2 * k), 30 * k, shaft)
  for (let v = 0; v < 26 * k; v++) p.rect(x - (v > 13 * k ? 1 : 0), top + v, v > 13 * k ? 2 : 1, 1, Math.floor(v / (4 * k)) % 2 ? '#fff6e6' : mast)
  p.oval(x, top + 54 * k, 13 * k, 12 * k, (u, v) => (Math.abs(v - 0.1) < 0.13 ? (Math.floor(u * 9) % 2 ? '#ffe9a0' : '#5a4a72') : u + v < -0.45 ? '#fff6e6' : u + v < 0.5 ? ball : shaft))
  p.rect(x - 5 * k, top + 41 * k, 10 * k, 3 * k, shaft)
  p.rect(x - 4 * k, top + 66 * k, 8 * k, 3 * k, shaft)
}

/** The Brandenburg Gate: six columns, five ways through, and four horses on top. */
export function gate(p, x, y, foot) {
  const w = 112
  const [light, stone, dark, line] = ['#ffe6bc', '#e6bd94', '#b88880', '#6b4a5c']
  // What one sees through it.
  p.rect(x + 8, y + 26, w - 16, foot - y - 26, '#8a6488')
  p.rect(x + 8, foot - 16, w - 16, 16, '#d99a90')
  for (let i = 0; i < 6; i++) {
    const u = x + 5 + i * 18.6
    p.each(u, y + 30, 9, foot - y - 32, (a) => [light, light, stone, stone, light, stone, stone, dark, dark][a])
    p.rect(u - 1, y + 27, 11, 3, light); p.rect(u - 1, foot - 4, 11, 4, light); p.rect(u + 8, y + 28, 2, 2, dark); p.rect(u + 8, foot - 4, 2, 4, dark)
  }
  p.slab(x, y + 14, w, 13, [stone, light, dark], line)
  for (let u = 6; u < w - 6; u += 9) p.rect(x + u, y + 19, 5, 5, u % 18 === 6 ? dark : light)
  p.slab(x - 2, y + 11, w + 4, 3, [light, '#fff6e0', dark], line)
  p.slab(x + 24, y, w - 48, 11, [stone, light, dark], line); p.rect(x + 34, y + 3, w - 68, 5, dark); p.rect(x + 34, y + 3, w - 68, 1, line)
  // Small houses for the guard on either side.
  for (const u of [-15, w + 1]) { p.slab(x + u, y + 46, 14, foot - y - 46, [stone, light, dark], line); p.poly([[x + u - 2, y + 46], [x + u + 7, y + 40], [x + u + 16, y + 46]], light); p.rect(x + u + 4, foot - 14, 6, 14, line) }
  p.figure(HORSES, { g: '#4f8f80', l: '#8fc4a8', d: '#356a66' }, x + w / 2, y - 1)
}

const HORSES = [
  '..............l......',
  '.............lgl.....',
  '..............g......',
  '.............lg......',
  '.............lgg.....',
  '..l...l..l...lgg.....',
  '.lgl.lgllgl..lggg....',
  'lgg.lgglgg...lgggd...',
  '.gglgglgglggglgggd...',
  '.lggggggggggggggggd..',
  '.gggdgggdgggddggggd..',
  '.g.gd.g.gd.gd.dggd...',
  'g..g.g..g..g.d.gd.d..',
  'g..g.g..g..g..ddd....',
]
