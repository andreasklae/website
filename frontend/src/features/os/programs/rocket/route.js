// The nod to the thesis: A* through the field you just flew into.

import { H, W, screenY } from './game.js'

export const CELL = 4
/** How far the route keeps from a rock's edge: room for the rocket. */
export const CLEARANCE = 5
const COLS = W / CELL
const ROWS = Math.floor(H / CELL)
// Forwards, sideways and diagonally forwards: the rocket cannot turn back.
const MOVES = [[0, -1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 0, 1], [1, 0, 1]]

const centre = (i) => ({ x: (i % COLS) * CELL + CELL / 2, y: Math.floor(i / COLS) * CELL + CELL / 2 })

/** Points on the screen from the bottom edge to the top, or an empty list if there is no way. */
export function findRoute(game) {
  const blocked = new Uint8Array(COLS * ROWS)
  for (let i = 0; i < blocked.length; i++) {
    const p = centre(i)
    if (game.rocks.some((o) => Math.hypot(o.x - p.x, screenY(game, o) - p.y) < o.r + CLEARANCE)) blocked[i] = 1
  }
  const cost = new Float64Array(COLS * ROWS).fill(Infinity)
  const from = new Int16Array(COLS * ROWS).fill(-1)
  const done = new Uint8Array(COLS * ROWS)
  const open = []
  // Any free cell along the bottom may start it; one under the rocket is cheapest.
  for (let col = 0; col < COLS; col++) {
    const i = (ROWS - 1) * COLS + col
    if (blocked[i]) continue
    cost[i] = Math.abs(centre(i).x - game.x) / CELL * 1.5
    open.push(i)
  }
  const guess = (i) => cost[i] + Math.floor(i / COLS)
  while (open.length) {
    // The field is small enough that looking through the list beats keeping a heap.
    let best = 0
    for (let k = 1; k < open.length; k++) if (guess(open[k]) < guess(open[best])) best = k
    const [i] = open.splice(best, 1)
    if (done[i]) continue
    done[i] = 1
    if (i < COLS) {
      const route = []
      for (let at = i; at !== -1; at = from[at]) route.push(centre(at))
      return route.reverse()
    }
    for (const [dx, dy, length] of MOVES) {
      const col = (i % COLS) + dx
      if (col < 0 || col >= COLS) continue
      const j = i + dy * COLS + dx
      if (blocked[j] || done[j] || cost[i] + length >= cost[j]) continue
      cost[j] = cost[i] + length
      from[j] = i
      open.push(j)
    }
  }
  return []
}
