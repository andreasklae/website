// The buildings of the campus, each on its own piece of ground. A house is drawn from its far
// corner: x runs along the wall in the sun, y along the one in the shade.
import { noise } from './color.js'
import { BRACES } from './figures.js'
import { glow } from './iso.js'
import { sign } from './letters.js'

const PANE = ['#4a6f8a', '#5f8aa0', '#8fb9bf']
const LAMP = glow('#ffdf8c')

/** Glass with the sky in it, falling across the pane. */
const pane = (u, v) => PANE[(u + v) % 9 < 2 ? 2 : (u + v) % 9 < 5 ? 1 : 0]
const bricks = (a, b, joint) => (u, v) => {
  if (v % 3 === 2) return joint
  return noise(Math.floor((u + (Math.floor(v / 3) % 2) * 3) / 6), Math.floor(v / 3)) > 0.62 ? b : a
}
/** Windows set in a wall: the first at x, y, each w by h, `dx` and `dy` apart. */
const windows = (wall, { x, y, w, h, dx, dy, nx, ny, frame = '#f3ead6', lit = 0 }) => (u, v) => {
  const [i, j] = [Math.floor((u - x) / dx), Math.floor((v - y) / dy)]
  const [a, b] = [u - x - i * dx, v - y - j * dy]
  if (i < 0 || j < 0 || i >= nx || j >= ny || a >= w || b > h) return typeof wall === 'function' ? wall(u, v) : wall
  if (b === h) return frame
  if (noise(i + 3 * nx, j + 7) < lit) return LAMP
  return pane(u, v)
}
const courses = (colours, every) => (u, v) => colours[Math.floor(v / every) % colours.length]

/** Sandstone, a clock near the top, and a tree of nodes and edges down the front. */
export function tower(b) {
  const stone = (u, v) => (v % 6 === 5 ? '#d3a873' : (u + (Math.floor(v / 6) % 2) * 5) % 10 === 9 ? '#d9b07c' : '#e6c391')
  const nodes = [[17, 24], [9, 32], [25, 32], [5, 40], [13, 40], [21, 40], [29, 40]]
  const links = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]
  const near = (u, v, [ax, ay], [bx, by]) => {
    const k = Math.max(0, Math.min(1, ((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    return Math.hypot(u - ax - k * (bx - ax), v - ay - k * (by - ay))
  }
  const front = (u, v) => {
    const r = Math.hypot(u - 16.5, v - 11)
    if (r < 9) {
      if (r > 7.6) return '#6b4a3c'
      if ((Math.abs(u - 16.5) < 1 && v > 4 && v < 12) || (Math.abs(v - 11) < 1 && u > 15 && u < 22)) return '#3a2a2c'
      return '#fff6dc'
    }
    const hit = nodes.find(([x, y]) => Math.hypot(u - x, v - y) < 2.9)
    if (hit) return Math.hypot(u - hit[0], v - hit[1]) < 1.7 ? '#ffd766' : '#2f6d6a'
    if (links.some(([p, q]) => near(u, v, nodes[p], nodes[q]) < 0.8)) return '#2f6d6a'
    if (v > 45 && Math.abs(u - 17) < 5) return v < 47 ? '#6b4a3c' : Math.abs(u - 17) < 1 ? '#5b3428' : '#80492f'
    return stone(u, v)
  }
  b.box(-4, -4, 0, 42, 42, 4, { l: '#cfa878', t: '#e8cfa2' })
  b.box(0, 0, 4, 34, 34, 56, { l: front, r: windows(stone, { x: 8, y: 8, w: 5, h: 10, dx: 13, dy: 16, nx: 2, ny: 3, lit: 0.2 }) })
  b.box(-2, -2, 60, 38, 38, 3, { l: '#f3dcae', t: '#d9b07c' })
  b.spire(-1, -1, 63, 36, 31, { l: (u, v) => ((u + v) % 6 === 0 ? '#5aa08c' : '#6fb59d'), r: (u, v) => ((u + v) % 6 === 0 ? '#4d8c7d' : '#5fa391') })
  b.wire([17, 17, 94], [17, 17, 101], '#d9a441')
}

/** Ochre plaster, white columns under a pediment, and a flight of steps. */
export function hall(b) {
  const plaster = (u, v) => (v > 28 ? '#c9a06a' : v === 28 ? '#dcb67c' : v % 14 === 13 ? '#efcf92' : '#e9c380')
  const wall = windows(plaster, { x: 4, y: 5, w: 5, h: 8, dx: 10, dy: 13, nx: 8, ny: 2 })
  b.box(0, 0, 0, 84, 40, 34, { l: wall, r: windows(plaster, { x: 5, y: 5, w: 5, h: 8, dx: 11, dy: 13, nx: 3, ny: 2 }) })
  b.box(-1, -1, 34, 86, 42, 2, { l: '#fff3d6', t: '#e0c493' })
  const slates = (u, v) => (v % 4 === 0 ? '#80504a' : '#97625a')
  b.gable(-1, -1, 36, 86, 42, 12, 'x', { l: slates, end: (u, v) => (Math.hypot(u - 21, v - 8) < 2.6 ? '#5f8aa0' : '#e9c380') })
  // The portico stands out from the wall on six steps.
  const [x, wide, deep] = [22, 40, 13]
  for (let i = 0; i < 3; i++) b.box(x - 5 + i * 2, 40, i * 2, wide + 10 - i * 4, deep + 9 - i * 3, 2, { l: '#d8cdbd', r: '#cbbfb2', t: '#f4ebda' })
  b.left(x + 2, 40.5, 6, wide - 4, 28, (u, v) => (Math.abs(u - 18) < 4 && v > 10 ? (Math.abs(u - 18) < 1 ? '#4a2a28' : '#7a3f33') : '#c79c66'))
  for (let i = 0; i < 6; i++) {
    b.tube(x + 3 + i * 6.8, 40 + deep - 3, 6, 1.9, 27, (k, v) => (v < 2 || v > 25 ? '#ffffff' : k < -0.1 ? '#fffaf0' : k < 0.45 ? '#efe3d0' : '#b9a7a8'))
  }
  b.box(x - 1, 40, 33, wide + 2, deep, 4, { l: (u, v) => (v === 1 ? '#d9c7a6' : '#fff8e8'), r: '#e9dcc5', t: '#f4ebda' })
  b.gable(x - 1, 26, 37, wide + 2, deep + 14, 11, 'y', {
    l: slates,
    end: (u, v) => (v < 2 + Math.abs(u - 21) * 0.53 ? '#fffaf0' : Math.hypot(u - 21, v - 7) < 2.4 ? '#d9a441' : '#e6cfa4'),
  })
}

/** Coral cinema front with a lit marquee, a tall sign, a mast and a dish. */
export function media(b) {
  const plaster = courses(['#e58d74', '#e58d74', '#e58d74', '#e58d74', '#d97c66'], 2)
  const bulbs = (u, v) => ((v === 0 || v === 9) && u % 3 === 0 ? glow('#fff2b0') : v === 0 || v === 9 ? '#8e2f3c' : null)
  const front = (u, v) => {
    if (v > 28) {
      if (u < 4 || u > 45) return '#8e3f48'
      if (Math.abs(u - 25) < 8) return u === 25 || u === 17 || u === 33 ? '#5a2733' : glow(v > 39 ? '#e8a659' : '#ffd98a')
      // A film poster on each side of the doors.
      const p = u < 25 ? u - 6 : u - 35
      if (p >= 0 && p < 8 && v > 30 && v < 42) return p === 0 || p === 7 || v === 31 || v === 41 ? '#ffe9b8' : (p + v) % 5 < 2 ? '#3a4f7a' : u < 25 ? '#e9b04a' : '#5fa597'
      return '#c9665a'
    }
    if (v > 4 && v < 14 && u > 20 && u < 46) return (u - 21) % 9 === 8 ? '#e58d74' : pane(u, v)
    return plaster(u, v)
  }
  b.box(0, 0, 0, 50, 44, 44, { l: front, r: windows(plaster, { x: 6, y: 7, w: 26, h: 4, dx: 30, dy: 11, nx: 1, ny: 3, lit: 0.3 }), t: '#c9a08e' })
  b.box(-1, -1, 44, 52, 46, 2, { l: '#fbe3c0', t: '#b98f80' })
  b.box(10, 44, 18, 38, 10, 10, {
    l: (u, v) => bulbs(u, v) ?? sign('CINEMA', u - 6, v - 3, '#8e2f3c') ?? glow('#fff3d0'),
    r: (u, v) => bulbs(u, v) ?? '#fff3d0', t: '#8e2f3c',
  })
  // The tall sign rises past the roof.
  b.box(3, 44, 14, 6, 5, 44, { l: (u, v) => (u === 0 || u === 5 || v === 0 || v === 43 ? (v % 3 === 0 ? glow('#fff2b0') : '#8e2f3c') : v % 9 < 5 ? glow('#ffcf5a') : '#b23a48'), r: '#8e2f3c', t: '#8e2f3c' })
  b.box(24, 8, 46, 18, 16, 7, { l: '#d8b6a2', t: '#e9cbb4' })
  for (let i = 0; i < 6; i++) b.box(32, 15, 53 + i * 5, 2, 2, 5, { l: i % 2 ? '#fffaf0' : '#d8443c' })
  for (const z of [66, 74, 81]) b.wire([29, 20, z], [37, 12, z], '#fffaf0')
  // The dish listens to something low in the south.
  b.tube(13, 22, 46, 1.5, 7, '#8d8790')
  b.sheet(5, 14, 59, 17, 17, (u, v) => (Math.hypot(u - 8, v - 8) > 7 ? '#ffffff' : Math.hypot(u - 6, v - 6) > 6 ? '#e6dcdc' : '#c9bfc8'), { b: 0.25, c: -0.75, within: (u, v) => Math.hypot(u - 8.5, v - 8.5) < 8.5 })
  b.wire([13, 23, 54], [12, 33, 62], '#6b4a5c')
}

/** Dark brick, with a window as big as the wall that is a page of code, and braces on the roof. */
export function programming(b) {
  const wall = bricks('#4c5a7d', '#56668c', '#414d6e')
  const lines = [[0, 16, '#f28f6b'], [3, 12, '#7fd1c0'], [3, 22, '#f4e3b2'], [6, 14, '#ffd05e'], [6, 20, '#7fd1c0'], [3, 9, '#f28f6b'], [0, 5, '#f4e3b2']]
  const code = (u, v) => {
    if (u < 0 || v < 0 || u >= 40 || v >= 25) return null
    if (u === 0 || v === 0 || u === 39 || v === 24) return '#d9d3e0'
    const n = Math.floor((v - 3) / 3)
    const line = lines[n]
    if ((v - 3) % 3 === 2 || v < 3 || !line) return glow('#1f2742')
    if (u === 3) return glow('#5b668f')
    const at = u - 6 - line[0]
    return at >= 0 && at < line[1] && !(at > 3 && at % 7 === 5) ? glow(line[2]) : glow('#1f2742')
  }
  const front = (u, v) => {
    if (v > 31 && u > 6 && u < 50) {
      if (Math.abs(u - 28) < 6) return Math.abs(u - 28) < 1 ? '#2c2f48' : LAMP
      return (u - 7) % 8 === 7 ? '#d9d3e0' : pane(u, v)
    }
    return code(u - 8, v - 4) ?? wall(u, v)
  }
  b.box(0, 0, 0, 56, 40, 42, { l: front, r: windows(wall, { x: 5, y: 6, w: 7, h: 6, dx: 11, dy: 12, nx: 3, ny: 3, lit: 0.45, frame: '#d9d3e0' }), t: (u, v) => ((u + v) % 7 === 0 ? '#8a8ba0' : '#9696a9') })
  b.box(-1, -1, 42, 58, 42, 2, { l: '#d9d3e0', t: '#a9a8b8' })
  b.box(3, 3, 44, 50, 34, 0, { l: '#8a8ba0', t: '#878799' })
  b.box(5, 5, 44, 12, 9, 5, { l: '#b9b6c6', t: '#cfcbd6' })
  b.figure(BRACES, { y: glow('#ffd05e'), o: glow('#c47a2c') }, 36, 27, 47)
}

/** Low concrete with fans on the roof, racks behind glass, and cables that find their way out. */
export function machine(b) {
  const concrete = (u, v) => (v % 9 === 8 || u % 17 === 16 ? '#a3a3a8' : noise(u >> 1, v >> 1) > 0.9 ? '#adadb2' : '#b9b9bb')
  const front = (u, v) => {
    if (v > 5 && v < 22 && u > 3 && u < 35) {
      const a = (u - 4) % 8
      if (a === 7) return '#c9c9cc'
      if (v === 6 || v === 21) return '#6a6d7e'
      if ((v - 6) % 3 === 0) return glow('#10172a')
      if (a === 1) return glow(noise(u, v) > 0.4 ? '#59e08a' : '#ffb84d')
      if (a === 3) return glow(noise(u, v) > 0.7 ? '#5fd4ff' : '#27314f')
      return glow('#1c2440')
    }
    if (u > 38 && u < 47 && v > 9) return v === 10 || u === 39 || u === 46 ? '#6a6d7e' : v < 14 ? '#ffd05e' : (u + v) % 4 ? '#5b6076' : '#4d5268'
    return concrete(u, v)
  }
  const grille = (u, v) => (u > 5 && u < 40 && v > 5 && v < 18 ? (v % 3 === 0 ? '#5d6070' : '#878a96') : concrete(u, v))
  b.box(0, 0, 0, 50, 46, 26, { l: front, r: grille, t: '#9c9ca3' })
  b.box(-1, -1, 26, 52, 48, 2, { l: '#dadadb', t: '#a7a7ae' })
  for (const [x, y] of [[13, 13], [36, 13], [36, 34]]) {
    b.tube(x, y, 28, 8.5, 7, (k, v) => (v === 0 ? '#f0f0ee' : v % 2 ? '#a7a9b2' : '#c4c6cb'), (u, v) => {
      const [dx, dy] = [u - 8, v - 8]
      const r = Math.hypot(dx, dy)
      if (r > 7) return '#f0f0ee'
      return r < 1.8 ? '#e8b23c' : Math.floor((Math.atan2(dy, dx) / Math.PI + 1) * 3) % 2 ? '#565a6b' : '#343848'
    })
  }
  b.box(4, 26, 28, 18, 14, 6, { l: '#d98b45', t: '#eaa65c' })
  // Power and data: up through the roof, over the edge and into the ground.
  for (const [x, c] of [[37, '#e2622f'], [39.5, '#f0a03a'], [42, '#3a86a8']]) {
    b.wire([x - 8, 38, 29], [x, 48, 29], c); b.wire([x, 48, 29], [x, 50, 1], c)
  }
  b.box(35, 50, 0, 10, 5, 3, { l: '#8d8f99', t: '#b9b9bb' })
  b.box(-12, 44, 0, 7, 7, 9, { l: (u, v) => (v < 5 && v > 1 && u > 1 && u < 5 ? '#ffd05e' : '#5f8a78'), t: '#83ad96' })
  b.tube(-6, 30, 0, 5, 16, (k, v) => (v % 5 === 0 ? '#d9d9d6' : k < 0.2 ? '#f0efe9' : '#c6c6c8'), '#e4e4e0')
  b.wire([-3, 32, 14], [2, 36, 28], '#d9d9d6')
}

/** White boards and glass under a sawtooth roof, notes all over the windows, and a pencil by the door. */
export function studio(b) {
  const notes = ['#ffd84d', '#ff8fa3', '#7fd1e0', '#b4e07a', '#ffb05c']
  const glassy = (wide) => (u, v) => {
    if (v < 2 || v > 23) return '#fbf6ea'
    if (u % 16 === 0 || v === 13) return '#c98d55'
    const [i, j] = [Math.floor(u / 5), Math.floor(v / 5)]
    if (u % 5 > 0 && v % 5 > 0 && v % 5 < 5 && u < wide - 3 && noise(i * 3 + wide, j * 5) > 0.55) return notes[Math.floor(noise(i, j + wide) * 5)]
    return ['#a9d3d0', '#8fc0c4', '#c6e4da'][(u + v) % 11 < 3 ? 2 : (u + v) % 11 < 7 ? 0 : 1]
  }
  const right = (u, v) => {
    if (u > 13 && u < 25 && v > 6) return u === 14 || u === 24 || v === 7 ? '#8a5a36' : u === 19 ? '#8a5a36' : LAMP
    return u % 5 === 4 ? '#ddd2c0' : '#f6efe0'
  }
  b.box(-2, -2, 0, 68, 44, 2, { l: '#c9a77c', t: '#e4cfa4' })
  b.box(0, 0, 2, 64, 40, 26, { l: glassy(64), r: right, t: '#d9cdb9' })
  // Each tooth lets in the light from one side and keeps out the sun on the other.
  for (let i = 0; i < 4; i++) {
    const x = i * 16
    b.sheet(x, 0, 28, 16, 40, (u, v) => (v % 8 === 0 ? '#c9654a' : u > 14 ? '#f0a184' : '#de7f62'), { b: 0.8 })
    b.right(x + 16, 0, 28, 40, 13, (u, v) => (v === 0 || u % 8 === 0 ? '#fbf6ea' : '#a9d3d0'))
    b.left(x, 40, 28, 16, 13, (u, v) => (v >= 13 - (u + 1) * 0.8 ? '#f6efe0' : null))
  }
  // The pencil, as tall as the house.
  b.tube(72, 45, 0, 3.2, 32, (k, v) => (v < 4 ? '#ff8fa3' : v < 7 ? '#cfd3d6' : k < -0.3 ? '#ffe27a' : k < 0.3 ? '#f7c23c' : '#d99a2b'), '#ff8fa3')
  b.box(68, 41, 0, 9, 9, 2, { l: '#c9a77c', t: '#d9bd90' })
  b.box(28, 48, 0, 12, 4, 4, { l: '#a4673c', t: '#c98d55' })
}

/** Red boards and white corners, a clock, and a roof out over the platform. */
export function station(b) {
  const boards = (wide) => (u, v) => (u < 2 || u >= wide - 2 ? '#fbf1dd' : v > 19 ? '#8a7a78' : v % 3 === 2 ? '#a83a34' : '#c14a3e')
  const front = (u, v) => {
    if (Math.abs(u - 17) < 5 && v > 6) return Math.abs(u - 17) > 3.5 || v === 7 ? '#fbf1dd' : u === 17 ? '#3f5a52' : '#55796c'
    return windows(boards(34), { x: 5, y: 6, w: 5, h: 8, dx: 19, dy: 20, nx: 2, ny: 1, frame: '#fbf1dd', lit: 0.5 })(u, v)
  }
  b.box(0, 0, 0, 34, 56, 22, { l: front, r: windows(boards(56), { x: 7, y: 6, w: 6, h: 9, dx: 12, dy: 20, nx: 4, ny: 1, frame: '#fbf1dd', lit: 0.6 }) })
  const tiles = (u, v) => ((v + (Math.floor(u / 3) % 2)) % 4 === 0 ? '#4d5268' : '#626880')
  b.gable(-3, -3, 22, 40, 62, 13, 'y', {
    l: tiles,
    end: (u, v) => {
      const r = Math.hypot(u - 19.5, v - 8)
      if (r < 4) return r > 3 ? '#3a2a2c' : (u === 19 && v < 9) || (v === 8 && u > 19) ? '#3a2a2c' : '#fff6dc'
      return v < 2 + Math.abs(u - 19.5) * 0.65 ? '#fbf1dd' : '#c14a3e'
    },
  })
  b.box(8, 8, 26, 5, 5, 14, { l: '#b5674e', t: '#6b4a3c' })
}

/** Poles, planks and a crane: what a course nobody has made room for moves into. */
export function scaffold(b) {
  const brick = bricks('#d18a5e', '#dc9a6c', '#b57450')
  b.box(0, 0, 0, 44, 34, 3, { l: '#b8aca0', t: '#cbbfb0' })
  b.box(4, 4, 3, 36, 26, 22, { l: (u, v) => (v < 4 + noise(Math.floor(u / 6)) * 9 ? null : u % 12 > 3 && u % 12 < 9 && v > 12 && v < 19 ? '#5a4348' : brick(u, v)), r: brick, t: '#8f6b58' })
  for (const z of [12, 22, 32]) b.box(1, 32, z, 42, 5, 1, { l: '#c9995c', t: '#e6bd7c' })
  for (let x = 2; x < 46; x += 10) { b.wire([x, 37, 0], [x, 37, 38], '#ece6da'); b.wire([x, 32, 0], [x, 32, 38], '#b9b0a8') }
  b.wire([2, 37, 1], [22, 37, 32], '#e8b23c'); b.wire([22, 37, 1], [42, 37, 32], '#e8b23c')
  for (let i = 0; i < 11; i++) b.box(48, 6, i * 6, 3, 3, 6, { l: i % 2 ? '#f7c23c' : '#e0a02c' })
  b.box(3, 6, 66, 54, 3, 3, { l: (u) => (u % 6 < 3 ? '#f7c23c' : '#e0a02c'), t: '#ffe27a' })
  b.box(53, 5, 60, 5, 5, 6, { l: '#8d8790' })
  b.wire([14, 8, 66], [14, 8, 40], '#5a4348')
  b.box(9, 5, 34, 10, 6, 5, { l: brick, t: '#e8ad80' })
}
