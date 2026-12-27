// The train in the station, standing along the near track.

const WINDOW = (u, v) => ((u + v) % 7 < 2 ? '#8fb9bf' : '#35506a')

function side(u, v, long) {
  if (v < 2) return '#f4ebda'
  if (v > 13) return '#3b3546'
  if (v === 10) return '#ffd05e'
  if (u % 27 > 21) return u % 27 === 22 || v < 4 ? '#17544f' : v < 9 ? WINDOW(u, v) : '#2f8076'
  if (v > 3 && v < 9 && u > 3 && u < long - 3) return u % 9 === 8 ? '#f4ebda' : WINDOW(u, v)
  return v < 10 ? '#f4ebda' : '#23695f'
}

/** Two carriages, seen from their far end. */
export function train(b) {
  for (const [y, long] of [[-62, 58], [0, 60]]) {
    const front = (u, v) => {
      if (v < 2 || (v < 10 && (u === 0 || u === 11))) return '#f4ebda'
      if (v < 8) return WINDOW(u, v)
      if (v === 11 && (u < 3 || u > 8)) return '#fff2b0'
      return v > 13 ? '#3b3546' : v === 10 ? '#ffd05e' : '#2f8076'
    }
    b.box(0, y, 2, 12, long, 16, { l: front, r: (u, v) => side(u, v, long), t: (u, v) => (u < 2 || u > 9 ? '#cfc6c0' : v % 12 === 0 ? '#bdb4b2' : '#e4dcd4') })
    b.box(3, y + 14, 18, 6, 18, 3, { l: '#a99fa4', t: '#c2b9ba' })
  }
}

/** The same train seen from the side, `long` pixels of it, its roof at y. It drives to the right. */
export function trainSide(p, x, y, long) {
  const car = 74
  p.each(x, y, long, 28, (u, v) => {
    const from = long - 1 - u
    if (from % car === car - 1 || (from % car === car - 2 && v > 3)) return v > 6 && v < 22 ? '#3b3546' : null
    // The nose slopes back.
    if (from < 9 && v < 9 - from) return null
    if (v > 24) return from % car > 10 && from % car < 24 ? '#2a2636' : from % car > 48 && from % car < 62 ? '#2a2636' : null
    if (v > 21) return '#3b3546'
    if (from < 10 && v > 3 && v < 12) return from + v < 11 ? '#f4ebda' : WINDOW(u, v)
    if (from < 3 && v === 17) return '#fff2b0'
    const here = from % car
    if (here > 32 && here < 43 && v > 3) return here === 33 || here === 42 || here === 38 ? '#17544f' : v < 13 && v > 5 ? WINDOW(u, v) : '#2f8076'
    if (v > 4 && v < 13 && here > 11 && here < 70 && here % 10 !== 1) return WINDOW(u, v)
    return v === 0 ? '#ffffff' : v < 15 ? '#f4ebda' : v === 15 ? '#ffd05e' : v < 19 ? '#2f8076' : '#23695f'
  })
}
