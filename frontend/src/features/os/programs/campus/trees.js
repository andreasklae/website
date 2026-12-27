// Trees, hedges and other things that grow, in their autumn colours.
const LEAVES = {
  green: ['#a8bd58', '#7f9f49', '#5f8344', '#466a42'],
  gold: ['#ffdc6e', '#f2b843', '#d99433', '#a96c30'],
  rust: ['#f7a35c', '#e07a40', '#bd5836', '#8c3f35'],
  fir: ['#6f9a5c', '#4d7d53', '#38664b', '#2b4f44'],
}

export function tree(b, x, y, kind, size = 9) {
  if (kind === 'fir') {
    b.wire([x, y, 0], [x, y, 5], '#6b4a3c')
    for (let i = 0; i < 4; i++) b.crown(x, y, 7 + i * size * 0.55, size * (0.85 - i * 0.2), LEAVES.fir, 0.75)
    return
  }
  const bark = kind === 'gold' ? ['#f4ebda', '#cfc0b4'] : ['#7d5642', '#5f4038']
  b.wire([x, y, 0], [x, y, size], bark[0])
  b.wire([x + 0.6, y - 0.6, 0], [x + 0.6, y - 0.6, size], bark[1])
  b.crown(x, y, size * 1.55, size, LEAVES[kind], 0.95)
  b.crown(x - 2, y + 3, size * 1.25, size * 0.62, LEAVES[kind], 0.85)
}

export const bush = (b, x, y, kind = 'green', size = 4) => b.crown(x, y, size * 0.6, size, LEAVES[kind], 0.75)
