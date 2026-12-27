import { seeded } from './route.js'
import { newPad } from './ink.js'
import { eachDot, widthOf } from './font.js'
import { box, face, mark, render, sideMark } from './model.js'

const WHITE = '#f4ecdf'
const GLOW = '#ffd27a*'

/* Trees, light from the fjord on their left. */

function birch(seed, leaves = ['#8a4a1e', '#c8761e', '#f0a42c', '#ffd25a']) {
  const rand = seeded(seed)
  const p = newPad(64, 104)
  const lean = (rand() - 0.5) * 10
  const trunk = (y) => 32 + lean * (1 - y / 104) ** 1.5
  for (let y = 26; y < 104; y++) {
    const wide = y > 70 ? 4 : y > 45 ? 3 : 2
    for (let k = 0; k < wide; k++) p.dot(trunk(y) - wide / 2 + k, y, k === wide - 1 ? '#9a90a4' : '#f2ecea')
    if (rand() < 0.28) p.rect(Math.round(trunk(y) - wide / 2 + rand() * 2), y, 2, 1, '#2c2430')
  }
  for (const [y, dx] of [[52, -15], [44, 14], [60, 13], [36, -10]]) p.line(trunk(y), y, trunk(y) + dx, y - 14, '#b8aeb8')
  const clumps = Array.from({ length: 60 }, () => {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand())
    return [32 + lean * 0.7 + Math.cos(a) * r * 22, 33 + Math.sin(a) * r * 26, 2.5 + rand() * 3.5]
  }).sort((a, b) => b[1] - a[1])
  for (const [x, y, r] of clumps) {
    p.oval(x, y + 1.5, r, r * 0.8, leaves[0])
    p.oval(x - 0.6, y, r * 0.85, r * 0.66, leaves[1])
    p.oval(x - r * 0.3, y - r * 0.2, r * 0.55, r * 0.42, leaves[2])
    p.oval(x - r * 0.45, y - r * 0.35, r * 0.22, r * 0.16, leaves[3])
  }
  // Leaves let go of one at a time.
  for (let i = 0; i < 420; i++) {
    const [x, y] = [4 + rand() * 56, 6 + rand() * 60]
    if (rand() < 0.5 && p.at(x | 0, y | 0)) p.dot(x, y, leaves[Math.min(3, Math.floor(rand() * 2.4 + (x < 32) + (y < 34) * 0.6))])
    else if (p.at((x | 0) + 2, y | 0) || p.at((x | 0) - 2, y | 0)) p.dot(x, y, leaves[1])
  }
  return p.sprite(5.6)
}

function spruce(seed, greens = ['#0e2a30', '#1a4440', '#2c6248', '#5a8a4c']) {
  const rand = seeded(seed)
  const p = newPad(56, 112)
  p.rect(26, 100, 4, 12, '#3a2430')
  let y = 4
  p.line(28, 0, 28, 8, greens[1])
  for (let tier = 0; y < 102; tier++) {
    const half = 3 + tier * 2.35
    const tall = 9 + tier * 0.7
    for (let dy = 0; dy < tall; dy++) {
      const wide = half * (0.25 + 0.75 * dy / tall) + rand() * 1.6
      for (let x = -wide; x <= wide; x++) {
        const s = x / wide + (rand() - 0.5) * 0.7
        const c = dy > tall - 2 ? greens[0] : s < -0.55 ? greens[3] : s < -0.05 ? greens[2] : s < 0.55 ? greens[1] : greens[0]
        p.dot(28 + x, y + dy + Math.abs(x) * 0.22, c)
      }
    }
    y += tall * 0.68
  }
  return p.sprite(5.2)
}

function bush() {
  const rand = seeded(5)
  const p = newPad(44, 26)
  for (let i = 0; i < 16; i++) {
    const [x, y, r] = [8 + rand() * 28, 12 + rand() * 9, 4 + rand() * 3]
    p.oval(x, y + 1, r, r * 0.8, '#5a2438'); p.oval(x - 1, y, r * 0.8, r * 0.6, '#98404a'); p.oval(x - 2, y - 1.5, r * 0.4, r * 0.3, '#d8705a')
  }
  return p.sprite(2.8, 22, 25)
}

function stone() {
  const p = newPad(40, 26)
  p.poly([[2, 26], [6, 12], [15, 3], [27, 5], [36, 15], [39, 26]], '#5c5470')
  p.poly([[2, 26], [6, 12], [15, 3], [18, 12], [12, 26]], '#a094a0')
  p.poly([[15, 3], [27, 5], [24, 12], [18, 12]], '#c4b4b0')
  p.poly([[27, 5], [36, 15], [39, 26], [28, 26], [24, 12]], '#403a58')
  p.line(18, 12, 12, 25, '#786c84'); p.rect(8, 21, 5, 2, '#7c8a50'); p.rect(20, 5, 4, 1, '#8c9a58')
  return p.sprite(2.6)
}

function tuft(colours) {
  const rand = seeded(colours.length + colours[0].charCodeAt(3))
  const p = newPad(20, 11)
  for (let i = 0; i < 22; i++) { const x = 3 + rand() * 14; p.line(x, 11, x + (x - 10) * 0.35, 1 + rand() * 7, colours[Math.floor(rand() * colours.length)]) }
  return p.sprite(1.3)
}

/** Left and right of the arch, and up, in metres: the mountain a tunnel goes through. */
export const CRAG = { left: 34, right: 86, up: 52, down: 24, ppm: 4 }

function crag() {
  const { left, right, up, down, ppm } = CRAG
  const rand = seeded(14)
  const p = newPad((left + right) * ppm, (up + down) * ppm)
  const [ox, oy] = [left * ppm, up * ppm]
  const outline = [[-33, -24], [-31, -4], [-28, 6], [-24, 11], [-19, 22], [-12, 28], [-6, 36], [2, 39], [9, 36], [17, 42], [27, 48], [36, 45], [50, 51], [66, 47], [86, 50]]
  const edge = []
  let [k, rough] = [0, 0]
  for (let x = 0; x < p.w; x++) {
    const m = (x - ox) / ppm
    while (k < outline.length - 2 && outline[k + 1][0] < m) k++
    const [[xa, ya], [xb, yb]] = [outline[k], outline[k + 1]]
    rough = rough * 0.86 + (rand() - 0.5) * 3
    edge.push(m < xa ? p.h : oy - (ya + (yb - ya) * (m - xa) / (xb - xa)) * ppm + rough)
  }
  // Slabs of rock, leaning, each with a lit left face and a dark right one, and ledges where heather holds on.
  const rock = ['#a898a8', '#887a92', '#6c607c', '#544a68', '#40385a']
  const slabs = Array.from({ length: 46 }, () => ({ x: rand() * p.w, wide: 14 + rand() * 34, lean: (rand() - 0.3) * 0.5, from: rand() * 0.7 }))
  for (let x = 0; x < p.w; x++) {
    for (let y = Math.max(0, Math.ceil(edge[x])); y < p.h; y++) {
      const deep = y - edge[x]
      let tone = 2
      let near = 1e9
      for (const s of slabs) {
        if (y < s.from * p.h * 0.6) continue
        const d = x - (s.x + (y - oy) * s.lean) + Math.sin(y * 0.09 + s.x) * 2.4
        if (Math.abs(d) < near && Math.abs(d) < s.wide) { near = Math.abs(d); tone = d < 0 ? 1 : 3; if (d > -3 && d <= 0) tone = 0; if (d > 0 && d < 2) tone = 4 }
      }
      if (rand() < 0.09) tone = Math.max(0, Math.min(4, tone + (rand() < 0.5 ? -1 : 1)))
      const ledge = Math.sin(y * 0.09 + Math.sin(x * 0.03) * 1.2 + x * 0.05)
      const green = deep < 5 + rand() * 9 || (ledge > 0.95 && Math.sin(x * 0.11 + y * 0.03) + rand() > 0.9)
      p.dot(x, y, green ? (tone < 2 ? '#9c8a48' : rand() < 0.3 ? '#98603c' : tone > 3 ? '#4c4a3c' : '#6c6840') : rock[tone])
    }
  }
  // The way in is left open.
  p.poly([[-8.4, -0.2], [-8.4, 4], [-5.7, 6.8], [0, 8], [5.7, 6.8], [8.4, 4], [8.4, -0.2]].map(([x, y]) => [ox + x * ppm, oy - y * ppm]), null)
  return p.sprite(left + right, ox, oy)
}

/* What people put there. */

/** A house with its gable towards you: walls with boards in them, white corners, a roof, lit windows. */
function house({ w, d, wall, high, roof, dark, colour, trim = WHITE, ground = 0, windows, more = [], yaw, ppm = 13, side = -1 }) {
  const [x, top] = [w / 2, high + roof]
  const boards = []
  const n = Math.round(w / 0.42)
  // Every other board a shade darker, up to where the roof cuts it.
  for (let i = 1; i < n; i += 2) {
    const [a, b] = [-x + i * w / n, -x + (i + 1) * w / n]
    const cut = (u) => top - Math.abs(u) / x * roof
    boards.push({ c: dark, flat: true, at: [[a, ground, -d / 2 - 0.01], [a, cut(a), -d / 2 - 0.01], [b, cut(b), -d / 2 - 0.01], [b, ground, -d / 2 - 0.01]] })
  }
  const m = Math.round(d / 0.5)
  for (let i = 1; i < m; i += 2) boards.push(sideMark(side * (x + 0.01), -d / 2 + i * d / m, -d / 2 + (i + 1) * d / m, ground, high, dark))
  const out = 0.4
  const eave = (dir) => face(wall, [0, top + 0.12, -d / 2 - out], [0, top + 0.12, d / 2 + out], [dir * (x + out), high - out * roof / x + 0.12, d / 2 + out], [dir * (x + out), high - out * roof / x + 0.12, -d / 2 - out])
  const board = (dir) => ({ c: trim, flat: true, at: [[0, top + 0.12, -d / 2 - out - 0.02], [dir * (x + out), high - out * roof / x + 0.12, -d / 2 - out - 0.02], [dir * (x + out), high - out * roof / x - 0.16, -d / 2 - out - 0.02], [0, top - 0.18, -d / 2 - out - 0.02]] })
  const pane = (cx, y, pw, ph) => [mark(cx - pw / 2 - 0.12, cx + pw / 2 + 0.12, y - 0.12, y + ph + 0.12, -d / 2 - 0.05, trim), mark(cx - pw / 2, cx + pw / 2, y, y + ph, -d / 2 - 0.08, GLOW), mark(cx - 0.05, cx + 0.05, y, y + ph, -d / 2 - 0.1, trim), mark(cx - pw / 2, cx + pw / 2, y + ph * 0.5, y + ph * 0.5 + 0.09, -d / 2 - 0.1, trim)]
  return render([
    { c: colour, at: [[-x, ground, -d / 2], [-x, high, -d / 2], [0, top, -d / 2], [x, high, -d / 2], [x, ground, -d / 2]] },
    face(colour, [-x, ground, -d / 2], [-x, high, -d / 2], [-x, high, d / 2], [-x, ground, d / 2]),
    face(colour, [x, ground, -d / 2], [x, high, -d / 2], [x, high, d / 2], [x, ground, d / 2]),
    ...boards, eave(-1), eave(1), board(-1), board(1),
    mark(-x, -x + 0.22, ground, high, -d / 2 - 0.04, trim), mark(x - 0.22, x, ground, high, -d / 2 - 0.04, trim),
    sideMark(side * (x + 0.04), -d / 2, -d / 2 + 0.22, ground, high, trim),
    ...windows.front.flatMap((a) => pane(...a)),
    ...windows.side.flatMap(([z, y, pw, ph]) => [sideMark(side * (x + 0.05), z - pw / 2 - 0.12, z + pw / 2 + 0.12, y - 0.12, y + ph + 0.12, trim), sideMark(side * (x + 0.08), z - pw / 2, z + pw / 2, y, y + ph, GLOW), sideMark(side * (x + 0.1), z - 0.05, z + 0.05, y, y + ph, trim)]),
    ...more,
  ], { yaw, ppm, away: 26 })
}

const RED = { colour: '#b8323a', dark: '#982632' }
const door = (x0, x1, y, d, c) => [mark(x0 - 0.12, x1 + 0.12, y, y + 2.1, -d / 2 - 0.05, WHITE), mark(x0, x1, y, y + 2, -d / 2 - 0.08, c)]

/** A fisherman's cabin on stilts over the water. */
const rorbu = (look = RED) => house({
  w: 5, d: 7, high: 3, roof: 2.1, wall: '#4c4860', ...look, yaw: -0.5, side: 1, ground: 0,
  windows: { front: [[-1.2, 1, 1, 1.1], [0, 3.2, 0.7, 0.7]], side: [[-1.6, 1, 1.1, 1.1], [1.4, 1, 1.1, 1.1]] },
  more: [...door(0.6, 1.5, 0, 7, '#2c5a6c'), ...box(-3, 3, -0.2, 0, -4.8, 3.6, '#8a7484'), ...[-2.6, 0, 2.6].flatMap((x) => [-4.5, -1, 3].flatMap((z) => box(x - 0.1, x + 0.1, -4, -0.2, z - 0.1, z + 0.1, '#4a3848')))],
})
/** Up from the road, with grass on the roof. */
const cabin = () => house({
  w: 6.4, d: 7, high: 2.6, roof: 1.9, wall: '#6c8a3c', ...RED, yaw: 0.45, ppm: 12,
  windows: { front: [[-1.7, 0.9, 1.1, 1.1], [1.8, 0.9, 1.1, 1.1]], side: [[-1.5, 0.9, 1.2, 1.1], [1.5, 0.9, 1.2, 1.1]] },
  more: [...door(-0.45, 0.45, 0, 7, '#30483c'), ...box(-3.2, 3.2, -1.4, 0, -3.5, 3.5, '#7c7484'), ...box(1.0, 1.7, 3.6, 5.3, 0.2, 0.9, '#8c7c84')],
})
const home = () => house({
  w: 6.6, d: 8, high: 4.8, roof: 2.3, wall: '#544a60', colour: '#f0dcae', dark: '#e0c890', yaw: 0.4, ppm: 11,
  windows: { front: [[-1.8, 1, 1.1, 1.2], [1.8, 1, 1.1, 1.2], [-1.8, 3.3, 1.1, 1.2], [1.8, 3.3, 1.1, 1.2], [0, 5.3, 0.8, 0.8]], side: [[-2, 1, 1.2, 1.2], [2, 1, 1.2, 1.2], [-2, 3.3, 1.2, 1.2], [2, 3.3, 1.2, 1.2]] },
  more: [...door(-0.5, 0.5, 0, 8, '#983438'), ...box(-3.3, 3.3, -1.6, 0, -4, 4, '#7c7484'), ...box(-0.4, 0.4, 6.6, 8.1, 1, 1.8, '#a85c4c')],
})
const barn = () => house({
  w: 9, d: 14, high: 4.6, roof: 3.6, wall: '#5a5468', ...RED, yaw: 0.45, ppm: 8.5,
  windows: { front: [[0, 5.2, 1.1, 1.1]], side: [[-4, 1.6, 1.2, 0.9], [0, 1.6, 1.2, 0.9], [4, 1.6, 1.2, 0.9]] },
  more: [mark(-1.8, 1.8, 0, 3.5, -7.06, WHITE), mark(-1.6, 1.6, 0, 3.3, -7.1, '#6c2430'), { c: WHITE, flat: true, at: [[-1.6, 0, -7.14], [-1.3, 0, -7.14], [1.6, 3.3, -7.14], [1.3, 3.3, -7.14]] }, { c: WHITE, flat: true, at: [[1.6, 0, -7.14], [1.3, 0, -7.14], [-1.6, 3.3, -7.14], [-1.3, 3.3, -7.14]] }, ...box(-4.5, 4.5, -1.5, 0, -7, 7, '#7c7484')],
})

/** Cod hung to dry, the reason anyone lives here. */
function rack() {
  const p = newPad(110, 62)
  const wood = ['#6c5464', '#a08890', '#483848']
  for (const x of [8, 40, 72, 100]) { p.line(x + 7, 4, x - 5, 61, wood[2], 2); p.line(x - 4, 4, x + 8, 61, wood[0], 2); p.line(x - 5, 4, x + 7, 61, wood[1]) }
  for (const y of [12, 26]) {
    p.rect(0, y, 110, 2, wood[1]); p.rect(0, y + 2, 110, 1, wood[2])
    for (let x = 3; x < 106; x += 4) {
      const long = 9 + (x * 7 + y) % 4
      p.rect(x, y + 3, 3, long, '#c8a888'); p.rect(x, y + 3, 1, long, '#f0d4a8'); p.rect(x + 2, y + 5, 1, long - 1, '#8c6c68'); p.dot(x, y + 3 + long, '#8c6c68'); p.dot(x + 2, y + 3 + long, '#8c6c68')
    }
  }
  return p.sprite(9.5)
}

function lighthouse() {
  const p = newPad(56, 104)
  p.poly([[0, 104], [6, 92], [18, 85], [40, 84], [50, 93], [56, 104]], '#5c5470'); p.poly([[0, 104], [6, 92], [18, 85], [22, 93], [14, 104]], '#9c90a0')
  p.poly([[18, 88], [21, 30], [35, 30], [39, 88]], WHITE); p.poly([[30, 88], [30, 30], [35, 30], [39, 88]], '#b4a4b4')
  for (const [y, t] of [[38, 10], [60, 11]]) { p.poly([[21 - (y - 30) * 0.055, y], [35 + (y - 30) * 0.07, y], [35 + (y + t - 30) * 0.07, y + t], [21 - (y + t - 30) * 0.055, y + t]], '#d03a40'); p.poly([[30, y], [35 + (y - 30) * 0.07, y], [35 + (y + t - 30) * 0.07, y + t], [30, y + t]], '#982834') }
  p.rect(17, 27, 22, 3, '#3c3048'); p.rect(20, 15, 16, 12, '#fff0b0*'); p.rect(24, 15, 1, 12, '#3c3048'); p.rect(31, 15, 1, 12, '#3c3048')
  p.poly([[17, 15], [28, 4], [39, 15]], '#d03a40'); p.rect(27, 0, 2, 5, '#3c3048'); p.rect(26, 74, 5, 9, '#3c3048')
  return p.sprite(9)
}

/** A small wooden fishing boat, with the light on in the wheelhouse. */
function boat() {
  const p = newPad(76, 50)
  p.poly([[3, 30], [12, 34], [54, 34], [73, 25], [64, 46], [12, 46]], WHITE); p.poly([[5, 38], [67, 38], [64, 46], [12, 46]], '#b8a8b8'); p.poly([[3, 30], [12, 34], [54, 34], [73, 25], [72, 28], [54, 37], [12, 37], [4, 33]], '#2c5a8c')
  p.rect(12, 45, 52, 2, '#a83440')
  p.rect(16, 17, 17, 17, WHITE); p.rect(28, 17, 5, 17, '#c4b4c0'); p.rect(14, 15, 21, 3, '#d86a3c'); p.rect(18, 21, 5, 5, GLOW); p.rect(25, 21, 5, 5, GLOW)
  p.line(44, 34, 44, 3, '#5c4454', 2); p.line(44, 5, 66, 28, '#8c7480'); p.line(44, 5, 34, 16, '#8c7480'); p.rect(43, 1, 3, 3, '#fff6d0*'); p.rect(45, 6, 7, 4, '#d03a40'); p.rect(47, 6, 1, 4, '#28407c'); p.rect(45, 8, 7, 1, '#28407c')
  p.oval(8, 26, 3, 3, '#f08040'); p.oval(39, 32, 3, 3, '#f08040')
  return p.sprite(10, 38, 46)
}

function islet() {
  const p = newPad(90, 24)
  p.poly([[0, 24], [10, 16], [24, 12], [34, 4], [48, 2], [60, 9], [76, 14], [90, 24]], '#4c4664'); p.poly([[0, 24], [10, 16], [24, 12], [34, 4], [40, 12], [30, 24]], '#8c8098')
  p.poly([[34, 4], [48, 2], [60, 9], [46, 8]], '#7c8a50'); p.rect(0, 22, 90, 2, '#d8d0dc'); p.dot(44, 1, WHITE); p.dot(45, 0, WHITE); p.dot(52, 3, WHITE)
  return p.sprite(18)
}

/** Hay in white plastic. Tractor eggs, they are called. */
function bale() {
  const p = newPad(34, 26)
  p.oval(17, 13, 16, 12, '#b4a8bc'); p.oval(15, 12, 14, 11, '#e4dce0'); p.oval(12, 9, 8, 5, '#fffaf4')
  for (let x = 6; x < 30; x += 5) p.line(x, 6, x + 3, 21, '#cac0cc')
  return p.sprite(2.1, 17, 25)
}

function sheep() {
  const p = newPad(34, 26)
  for (const x of [9, 13, 22, 25]) p.rect(x, 18, 2, 8, '#2c2430')
  for (const [x, y, r] of [[10, 12, 6], [16, 10, 7], [23, 12, 6], [17, 14, 7]]) { p.oval(x, y + 1, r, r * 0.85, '#b4a4b0'); p.oval(x - 1, y, r * 0.85, r * 0.7, '#ece4e0') }
  p.oval(29, 9, 3, 4, '#2c2430'); p.rect(26, 6, 2, 2, '#2c2430'); p.dot(30, 8, '#fff6d0*')
  return p.sprite(1.9)
}

function pole() {
  const p = newPad(5, 44)
  p.rect(1, 0, 3, 44, '#e8542c'); p.rect(3, 0, 1, 44, '#a83428'); p.rect(1, 4, 3, 5, '#fff2d8*'); p.rect(1, 13, 3, 3, '#fff2d8*')
  return p.sprite(0.26)
}

/** Head outwards over the road, and a pool of light is drawn under it at night. */
function lamp() {
  const p = newPad(44, 124)
  p.rect(34, 12, 3, 112, '#6c6480'); p.rect(34, 12, 1, 112, '#a498ac'); p.rect(33, 108, 5, 16, '#544c68')
  p.line(35, 12, 26, 5, '#6c6480', 2); p.line(26, 5, 10, 4, '#6c6480', 2); p.rect(3, 3, 12, 3, '#544c68'); p.rect(4, 6, 10, 2, '#ffe0a0*')
  return p.sprite(2.7, 35, 124)
}

function flag() {
  const p = newPad(46, 124)
  p.rect(4, 2, 2, 122, WHITE); p.rect(6, 2, 1, 122, '#a89cac'); p.oval(5, 2, 2, 2, '#f0c040')
  const wave = (x) => Math.round(Math.sin(x * 0.22) * 1.6)
  for (let x = 0; x < 36; x++) {
    for (let y = 0; y < 26; y++) {
      const cross = (a, b) => (x >= 10 + a && x < 18 - a) || (y >= 9 + b && y < 17 - b)
      p.dot(7 + x, 6 + y + wave(x), cross(2, 2) ? '#28407c' : cross(0, 0) ? '#fcf6f0' : Math.cos(x * 0.22) < -0.3 ? '#a82834' : '#d8303c')
    }
  }
  return p.sprite(3.4, 5, 124)
}

/* Signs, as the Norwegian road authority would have them, nearly. */

const post = (p, x, from) => { p.rect(x, from, 2, p.h - from, '#a8a0b4'); p.rect(x + 2, from, 1, p.h - from, '#6c6480') }
const label = (p, str, x, y, c, size = 1) => eachDot(str, size, (dx, dy) => p.rect(Math.round(x - widthOf(str, size) / 2) + dx, y + dy, size, size, c))

/** A moose, 19 by 15, for the sign. */
const ELK = ['...x.x..x.x........', '...xxxxxxx.........', '....xxxx...........', '...xxxx............', '.xxxxxx..xxxx......', '.xxxxxxxxxxxxxxxx..', '..xx.xxxxxxxxxxxxx.', '.....xxxxxxxxxxxxxx', '......xxxxxxxxxxxxx', '......xxxxxxxxxxxx.', '......xx.xx..xx.xx.', '......xx.x...x..xx.', '......x..x...x...x.', '......x..x...x...x.', '......x..x...x...x.']

function mooseSign() {
  const p = newPad(52, 88)
  post(p, 25, 40)
  p.poly([[26, 0], [52, 46], [0, 46]], '#d8283c'); p.poly([[26, 9], [44, 41], [8, 41]], '#ffd23c')
  ELK.forEach((row, y) => [...row].forEach((c, x) => c === 'x' && p.dot(17 + x, 24 + y, '#241828')))
  p.rect(8, 50, 37, 13, '#ffd23c'); label(p, '0-5', 27, 53, '#241828')
  return p.sprite(2.1)
}
function limit() {
  const p = newPad(40, 84)
  post(p, 19, 36)
  p.oval(20, 20, 19, 19, '#d8283c'); p.oval(20, 20, 14, 14, '#fcf6ec'); label(p, '80', 20.5, 13, '#241828', 2)
  return p.sprite(1.7)
}
function e10() {
  const p = newPad(46, 76)
  post(p, 21, 24)
  p.rect(0, 0, 46, 26, '#fcf6ec'); p.rect(2, 2, 42, 22, '#1c7c50'); label(p, 'E10', 23, 6, '#fcf6ec', 2)
  return p.sprite(2.1)
}
function tunnelSign() {
  const p = newPad(46, 84)
  post(p, 21, 44)
  p.rect(0, 0, 46, 46, '#fcf6ec'); p.rect(2, 2, 42, 42, '#2858a8'); p.oval(23, 22, 15, 14, '#fcf6ec'); p.rect(8, 22, 31, 16, '#fcf6ec'); p.oval(23, 23, 11, 10, '#241828'); p.rect(12, 23, 23, 15, '#241828'); p.poly([[20, 38], [27, 38], [25, 24], [22, 24]], '#fcf6ec')
  return p.sprite(2)
}
function arrow(right) {
  const p = newPad(44, 52)
  post(p, 8, 36); post(p, 33, 36)
  p.rect(0, 0, 44, 38, '#241828'); p.rect(2, 2, 40, 34, '#ffd23c*')
  for (const dx of [6, 21]) {
    const at = (x) => (right ? x : 43 - x)
    for (let y = 4; y < 34; y++) for (let k = 0; k < 9; k++) p.dot(at(dx + k + 9 - Math.abs(y - 18.5) * 0.62), y, '#241828')
  }
  return p.sprite(1.9)
}

/** Across the road at each checkpoint: a steel frame with a yellow board, and the name of the place. */
export function gateway(name) {
  const p = newPad(272, 118)
  for (const x of [2, 263]) { p.rect(x, 4, 7, 114, '#8c84a0'); p.rect(x, 4, 2, 114, '#d0c4d0'); p.rect(x + 5, 4, 2, 114, '#5c5474') }
  p.rect(2, 8, 268, 3, '#d0c4d0'); p.rect(2, 11, 268, 2, '#5c5474'); p.rect(2, 34, 268, 3, '#b0a4b8')
  for (let x = 9; x < 260; x += 12) { p.line(x, 12, x + 6, 34, '#8c84a0'); p.line(x + 6, 34, x + 12, 12, '#8c84a0') }
  const w = Math.max(100, widthOf(name, 3) + 24)
  const x = Math.round(136 - w / 2)
  p.rect(x, 0, w, 44, '#241828'); p.rect(x + 1, 1, w - 2, 42, '#ffcf3a*'); p.rect(x + 3, 3, w - 6, 38, '#241828'); p.rect(x + 4, 4, w - 8, 36, '#ffcf3a*')
  label(p, name, 137, 12, '#241828', 3)
  for (const lx of [x - 14, x + w + 6]) { p.rect(lx, 14, 9, 9, '#241828'); p.oval(lx + 4, 18, 3, 3, '#ff7a3c*') }
  return p.sprite(17, 136, 118)
}

/* The one everybody comes for. */

const COAT = ['#2c1a28', '#4a2c30', '#6c4238', '#946048', '#c89868']
const BONE = ['#8c6a58', '#d8b888', '#f8e4b4']

/** `stride` is where it is in a step, 0 to 1. `cross` is when it has stopped to look at you. */
function moose(stride, cross) {
  const p = newPad(76, 72)
  const [shadow, dark, mid, light, pale] = COAT
  const leg = (x, phase, near) => {
    const s = cross ? 0 : Math.sin((stride + phase) * Math.PI * 2)
    const up = cross ? 0 : Math.max(0, Math.cos((stride + phase) * Math.PI * 2)) * 3
    const [knee, foot] = [x + s * 3, x + s * 7]
    p.line(x, 42, knee, 55, near ? mid : dark, near ? 5 : 4)
    p.line(knee, 54, foot, 69 - up, near ? pale : '#8c6a5c', 3)
    p.rect(Math.round(foot) - 2, Math.round(69 - up), 4, 2, shadow)
  }
  leg(28, 0.5, false); leg(59, 0, false)
  // Barrel, hump, and a behind too small for the rest of it.
  p.oval(45, 35, 21, 11, dark); p.oval(60, 34, 9, 10, dark); p.oval(31, 30, 11, 14, dark)
  p.oval(44, 32, 19, 8.5, mid); p.oval(31, 27, 10, 11, mid); p.oval(59, 32, 7, 7, mid)
  p.oval(40, 27, 14, 4, light); p.oval(29, 21, 6, 4, light); p.line(34, 23, 56, 25, light, 2)
  p.rect(67, 29, 2, 6, dark)
  leg(33, 0, true); leg(62, 0.5, true)
  const antler = (x, y, d) => {
    p.line(x, y, x + d * 6, y - 4, BONE[0], 3)
    p.oval(x + d * 11, y - 8, 6, 4.5, BONE[0]); p.oval(x + d * 11, y - 9, 5.4, 3.8, BONE[1])
    for (const [dx, dy] of [[5, -13], [8, -16], [12, -17], [16, -15], [18, -11]]) { p.line(x + d * 11, y - 8, x + d * dx, y + dy, BONE[1], 2); p.dot(x + d * dx, y + dy, BONE[2]) }
  }
  if (cross) {
    // Straight at you, eyes half shut.
    p.oval(20, 28, 8, 9, dark)
    antler(17, 19, -1); antler(23, 19, 1)
    p.poly([[9, 18], [14, 20], [13, 24], [7, 22]], light); p.poly([[31, 18], [26, 20], [27, 24], [33, 22]], light)
    p.oval(20, 22, 6.5, 6, mid); p.poly([[14, 22], [26, 22], [27, 38], [13, 38]], mid); p.oval(20, 38, 7.5, 5.5, light); p.oval(20, 40, 6, 3.5, pale)
    p.rect(16, 37, 2, 2, shadow); p.rect(23, 37, 2, 2, shadow); p.rect(17, 42, 7, 1, shadow); p.dot(16, 43, shadow); p.dot(24, 43, shadow)
    p.rect(14, 24, 4, 3, '#fff6e0*'); p.rect(23, 24, 4, 3, '#fff6e0*'); p.rect(16, 25, 2, 2, '#1a0c14'); p.rect(23, 25, 2, 2, '#1a0c14')
    p.rect(13, 22, 6, 2, shadow); p.rect(22, 22, 6, 2, shadow); p.dot(18, 24, shadow); p.dot(22, 24, shadow)
    p.poly([[18, 44], [23, 44], [21, 52]], dark)
  } else {
    p.poly([[20, 22], [32, 18], [32, 36], [22, 33]], dark)
    antler(20, 15, 1); antler(17, 15, -1)
    p.poly([[23, 14], [29, 12], [27, 17]], light)
    // A long face, going down into a longer lip.
    p.oval(19, 20, 6, 5.5, mid); p.poly([[14, 16], [22, 18], [19, 30], [7, 33], [4, 29]], mid); p.oval(7, 30, 5, 4, light); p.oval(6, 32, 4, 3, pale)
    p.rect(4, 29, 2, 2, shadow); p.line(5, 34, 10, 34, shadow); p.rect(15, 19, 2, 2, '#fff0c0*'); p.dot(15, 20, '#1a0c14')
    p.poly([[18, 31], [23, 31], [21, 41]], dark)
  }
  return p.sprite(3.5, 42, 71)
}

/** Everything by the road, painted once. Drawn to face left where it faces anywhere. */
export function scenery() {
  return {
    birch: birch(3), birch2: birch(11, ['#5a5a24', '#8c8a2c', '#c8b83c', '#f0dc6c']),
    spruce: spruce(4), spruce2: spruce(9, ['#122430', '#1c3c44', '#2c5650', '#4c7c5c']),
    bush: bush(), stone: stone(), tuft: tuft(['#b8a04c', '#8c8440', '#d8bc64']), tuft2: tuft(['#5c6a38', '#849048', '#48542e']), crag: crag(), rorbu: rorbu(), rorbu2: rorbu({ colour: '#e0a83c', dark: '#cc9430' }), cabin: cabin(), house: home(), barn: barn(),
    rack: rack(), lighthouse: lighthouse(), boat: boat(), islet: islet(), bale: bale(), sheep: sheep(), pole: pole(), lamp: lamp(), flag: flag(),
    mooseSign: mooseSign(), limit: limit(), e10: e10(), tunnelSign: tunnelSign(), arrowLeft: arrow(false), arrowRight: arrow(true),
    moose: [0, 0.25, 0.5, 0.75].map((s) => moose(s, false)), crossMoose: moose(0, true),
  }
}
