// The house that is not finished: drawings pinned up between bare bricks.
import { noise } from '../color.js'
import { spread } from './layout.js'

export function scaffold(p, n) {
  p.fade(0, 0, 416, 210, ['#8fcbd6', '#c6e4da', '#fbe9b8'])
  p.each(0, 24, 416, 188, (x, y) => {
    if (y < 14 + noise(Math.floor(x / 14)) * 34 || (y < 96 && x > 178 && x < 242)) return null
    const row = Math.floor(y / 6)
    const u = x + (row % 2) * 7
    if (y % 6 === 5 || u % 14 === 13) return '#c9a088'
    return noise(Math.floor(u / 14), row) > 0.6 ? '#dc9a6c' : '#cf885c'
  })
  p.rect(174, 118, 72, 6, '#cbbfb0')
  p.floor(212, (u, d, x, y) => (noise(x >> 1, y) > 0.93 ? '#a08c80' : noise(Math.floor(u / 30), Math.floor(d / 20)) > 0.5 ? '#cbbfb0' : '#c4b6a6'))
  for (const y of [40, 128]) { p.rect(0, y, 416, 5, '#e6bd7c'); p.rect(0, y + 5, 416, 2, '#a4753f') }
  for (const x of [10, 142, 274, 402]) { p.rect(x, 0, 4, 236, '#d9d3cc'); p.rect(x + 3, 0, 1, 236, '#8d8790') }
  const things = spread(n, { x: 20, y: 60, w: 376, h: 150, gap: 14, max: 130 }).map(({ x, y, w, h }, i) => {
    p.use(i + 1)
    p.shade(x + 4, y + 5, w, h)
    p.slab(x, y, w, h, ['#2f5d94', '#7fa8d4', '#1f3f6a'], '#24304f')
    p.each(x + 4, y + 4, w - 8, h - 8, (u, v) => (u % 9 === 0 || v % 9 === 0 ? '#3c6ca4' : null))
    if (h > 100) {
      const house = [[x + 20, y + h - 14], [x + 20, y + h - 36], [x + w / 2, y + h - 54], [x + w - 20, y + h - 36], [x + w - 20, y + h - 14]]
      house.forEach((q, k) => p.line(...q, ...house[(k + 1) % 5], '#d3e6f4'))
      p.line(x + 20, y + h - 36, x + w - 20, y + h - 36, '#a9c8e4')
      p.each(x + w / 2 - 6, y + h - 30, 12, 16, (u, v) => (u === 0 || v === 0 || u === 11 ? '#a9c8e4' : null))
      p.line(x + 20, y + h - 10, x + w - 20, y + h - 10, '#ffd05e')
    }
    for (const [u, v] of [[2, 2], [w - 5, 2], [2, h - 5], [w - 5, h - 5]]) p.rect(x + u, y + v, 3, 3, '#ffd05e')
    p.use(0)
    return { area: [x, y, w, h], plate: [x + 9, y + 10, w - 18, h > 100 ? h - 70 : h - 20] }
  })
  for (const x of [60, 300]) { p.shade(x - 4, 284, 66, 8); p.slab(x, 262, 56, 5, ['#e6bd7c', '#fff0c2', '#a4753f'], '#5b3a30'); p.line(x + 8, 268, x + 2, 288, '#a4753f', 3); p.line(x + 48, 268, x + 54, 288, '#a4753f', 3) }
  for (let i = 0; i < 9; i++) p.slab(168 + (i % 5) * 15 + (i > 4 ? 8 : 0), 286 - Math.floor(i / 5) * 8, 14, 7, ['#cf885c', '#f0b088', '#8f5838'], '#5b3a30')
  return { things, ink: 'chalk' }
}
