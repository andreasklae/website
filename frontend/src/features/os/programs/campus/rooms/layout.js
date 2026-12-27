/** Places for n things in this part of the wall: one row, or two when it gets crowded, with room `below` the first. */
export function spread(n, { x, y, w, h, gap = 8, max = 999, below = gap }) {
  const rows = n > 5 ? 2 : 1
  const across = Math.ceil(n / rows)
  const wide = Math.min(max, Math.floor((w - gap * (across - 1)) / across))
  const high = Math.floor((h - below * (rows - 1)) / rows)
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / across)
    const here = row < rows - 1 ? across : n - across * (rows - 1)
    const left = x + Math.round((w - here * wide - (here - 1) * gap) / 2)
    return { x: left + (i - row * across) * (wide + gap), y: y + row * (high + below), w: wide, h: high }
  })
}
