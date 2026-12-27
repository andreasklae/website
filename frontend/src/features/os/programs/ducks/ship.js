// KV Sortland as seen from the gun: rail, deck, a corner of the deckhouse, and the gun itself.
import { AIM, H, PIVOT, W } from './rules.js'
import { text } from './font.js'

const painter = (ctx) => (color, x, y, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h) }

export function paintDeck(ctx) {
  const px = painter(ctx)
  // Rail: two white bars on stanchions, the sea showing between.
  for (let x = 8; x < W; x += 34) {
    px('#232a36', x - 1, 199, 5, 22)
    px('#dfe4e6', x, 199, 3, 22)
  }
  for (const [y, h] of [[197, 4], [209, 2]]) {
    px('#232a36', 0, y - 1, W, h + 2)
    px('#e9edee', 0, y, W, h)
    px('#a9b4bc', 0, y + h - 1, W)
  }
  // Bulwark in the dark grey of the hull, and the deck planking behind it.
  px('#232a36', 0, 217, W, H - 217)
  px('#c9d0d4', 0, 217, W, 3)
  px('#56616f', 0, 221, W, 6)
  px('#3d4654', 0, 227, W, H - 227)
  for (let x = 5; x < W; x += 16) px('#8d99a6', x, 223)
  for (let y = 231; y < H; y += 5) for (let x = (y % 10) * 2; x < W; x += 6) px('#4c5665', x, y, 2, 1)

  // The deckhouse on the left, with the coastguard's slanting red, white and blue.
  const edge = (y) => Math.round(34 + (y - 150) * 0.12)
  for (let y = 150; y < H; y++) {
    const e = edge(y)
    px('#d9dfe0', 0, y, e)
    px('#aab5bc', e - 4, y, 4)
    px('#232a36', e, y)
    const s = Math.round((H - y) * 0.42) - 26
    for (const [from, w, color] of [[0, 7, '#c8313f'], [9, 4, '#fbfbf7'], [15, 7, '#1d3f7c']]) {
      const a = Math.max(0, s + from)
      const b = Math.min(e - 4, s + from + w)
      if (b > a) px(color, a, y, b - a)
    }
  }
  px('#232a36', 0, 148, edge(150) + 2, 2)
  px('#f4f6f4', 0, 145, edge(150) + 3, 3)
  text(ctx, 'W342', 4, 226, { color: '#1c222e', shadow: null })

  // A life ring on the right.
  const cx = 291
  const cy = 217
  for (let j = -13; j <= 13; j++) {
    for (let i = -13; i <= 13; i++) {
      const d = Math.sqrt(i * i + j * j)
      if (d > 13.3 || d < 6.5) continue
      px(d > 12.3 || d < 7.4 ? '#5a1d22' : Math.abs(Math.abs(i) - Math.abs(j)) < 4 ? '#f7f4ea' : '#e8622c', cx + i, cy + j)
    }
  }
  px('#d9dfe0', 208, 228, 66, 10)
  px('#232a36', 208, 238, 66)
  text(ctx, 'SORTLAND', 241, 230, { color: '#1c222e', shadow: null, align: 0.5 })
}

/** A line of square stamps: thick, and with no soft edges. */
function beam(ctx, color, ax, ay, bx, by, wa, wb = wa) {
  const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) || 1
  ctx.fillStyle = color
  for (let i = 0; i <= n; i++) {
    const k = i / n
    const w = Math.round(wa + (wb - wa) * k)
    ctx.fillRect(Math.round(ax + (bx - ax) * k - w / 2), Math.round(ay + (by - ay) * k - w / 2), w, w)
  }
}

/** Where the gun is pointing: its breech, its muzzle and the direction between. */
export function gunLine(aim, kick = 0) {
  const x = PIVOT.x + (aim.x - W / 2) * 0.08
  const y = PIVOT.y - 16 + ((aim.y - AIM.maxY) * 0.04)
  const d = Math.hypot(aim.x - x, aim.y - y) || 1
  const ux = (aim.x - x) / d
  const uy = (aim.y - y) / d
  // Shorter when aimed low, so the barrel never covers the mark.
  const length = Math.max(14, Math.min(42, d - 12))
  return { x, y, ux, uy, mx: x + ux * (length - kick), my: y + uy * (length - kick) }
}

export function paintGun(ctx, aim, heat, kick) {
  const px = painter(ctx)
  const g = gunLine(aim, kick)
  const at = (along, side = 0) => [g.x + g.ux * along - g.uy * side, g.y + g.uy * along + g.ux * side]
  // Pedestal.
  px('#161b26', 150, 228, 21, 12)
  px('#6b7686', 153, 229, 15, 11)
  px('#8d99a8', 154, 229, 4, 11)
  beam(ctx, '#161b26', 160, 232, g.x, g.y + 4, 11)
  // Ammunition box and belt.
  px('#161b26', 116, 219, 22, 17)
  px('#4f6145', 117, 220, 20, 15)
  px('#6d8257', 117, 220, 20, 3)
  text(ctx, '12,7', 127, 226, { color: '#d9d3a0', shadow: null, align: 0.5 })
  for (let i = 0; i < 6; i++) beam(ctx, i % 2 ? '#e0b84e' : '#a87b2c', 134 + i * 4, 221 - i * 1.5 + (i * i) / 8, 134 + i * 4, 221 - i * 1.5 + (i * i) / 8, 3)

  const barrel = heat > 0.85 ? '#d8582c' : heat > 0.6 ? '#86483a' : '#3a4355'
  const length = Math.hypot(g.mx - g.x, g.my - g.y)
  beam(ctx, '#10141d', ...at(6), g.mx, g.my, 7, 5)
  beam(ctx, barrel, ...at(6), g.mx, g.my, 5, 3)
  beam(ctx, heat > 0.6 ? '#ffb27a' : '#8a96ab', ...at(8, -1), ...at(length - 2, -1), 1)
  beam(ctx, '#10141d', ...at(length - 4), g.mx, g.my, 7)
  beam(ctx, '#2c3342', ...at(length - 3), ...at(length - 1), 5)
  // Sight.
  beam(ctx, '#10141d', ...at(14, -3), ...at(14, -8), 2)
  // Receiver and the two grips at the back.
  beam(ctx, '#10141d', ...at(-8), ...at(13), 15, 11)
  beam(ctx, '#49546a', ...at(-7), ...at(12), 12, 8)
  beam(ctx, '#7a879e', ...at(-6, -4), ...at(11, -3), 2)
  for (const side of [-1, 1]) {
    beam(ctx, '#10141d', ...at(-8, side * 4), ...at(-11, side * 13), 5)
    beam(ctx, '#10141d', ...at(-11, side * 13), ...at(-2, side * 14), 6)
    beam(ctx, '#8b5a38', ...at(-10, side * 13), ...at(-3, side * 14), 3)
  }
}
