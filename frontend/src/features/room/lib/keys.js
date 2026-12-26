// The keyboard's keys: which there are, where, and what is printed on them.
//
// Measured in key widths from the top left of the block. The letters are the
// Norwegian ones.

/** One key's width, in the room: 19 mm. */
export const PITCH = 0.102

const GREY = 'grey'

/** Lays out one row: a string is a key, [label, width] a wider one, a number a gap. */
const row = (y, x, items) => {
  const out = []
  for (const it of items) {
    if (typeof it === 'number') { x += it; continue }
    const [label, w = 1, h = 1] = Array.isArray(it) ? it : [it]
    out.push({ label, x, y, w, h, tone: label.length > 1 || h > 1 ? GREY : 'white' })
    x += w
  }
  return out
}

export const KEYS = [
  ...row(0, 0, ['Esc', 1, 'F1', 'F2', 'F3', 'F4', 0.5, 'F5', 'F6', 'F7', 'F8', 0.5, 'F9', 'F10', 'F11', 'F12', 0.25, 'Prt', 'Scr', 'Pse']),
  ...row(1.5, 0, ['|', ...'1234567890+\\', ['Back', 2], 0.25, 'Ins', 'Hm', 'PgU', 0.25, 'Num', '/', '*', '-']),
  ...row(2.5, 0, [['Tab', 1.5], ...'QWERTYUIOPÅ¨', ["'", 1.5], 0.25, 'Del', 'End', 'PgD', 0.25, '7', '8', '9', ['+', 1, 2]]),
  ...row(3.5, 0, [['Caps', 1.75], ...'ASDFGHJKLØÆ', ['Enter', 2.25], 3.5, '4', '5', '6']),
  ...row(4.5, 0, [['Shift', 2.25], ...'ZXCVBNM,.-', ['Shift', 2.75], 1.25, '↑', 1.25, '1', '2', '3', ['Ent', 1, 2]]),
  ...row(5.5, 0, [['Ctrl', 1.5], 1, ['Alt', 1.5], [' ', 7], ['Alt', 1.5], 1, ['Ctrl', 1.5], 0.25, '←', '↓', '→', 0.25, ['0', 2], '.']),
]

/** The size of the whole block. */
export const BLOCK = { w: 22.5, h: 6.5 }

/** Where each key's print is on the sheet of prints, one cell each. */
export const SHEET = { cols: 12, rows: 9, cell: 96 }

export function paintPrints(ctx) {
  const { cols, cell } = SHEET
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.fillStyle = '#2b2a28'
  ctx.textBaseline = 'top'
  KEYS.forEach(({ label }, i) => {
    const size = label.length === 1 ? 40 : 25
    ctx.font = `500 ${size}px "Helvetica Neue", Arial, sans-serif`
    ctx.fillText(label, (i % cols) * cell + 20, Math.floor(i / cols) * cell + 16)
  })
}
