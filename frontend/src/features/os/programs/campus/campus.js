// The campus: what stands where, and the little that moves.
import { NEW, PICTURE, STATION, BUILDINGS } from './buildings.js'
import { BICYCLE, BOARD, DUCK, FLAG, student } from './figures.js'
import { POND, SQUARE, TRACK, groundAt } from './ground.js'
import * as houses from './houses.js'
import { figurePixels, newWorld } from './iso.js'
import { hex, noise, tint } from './color.js'
import { train } from './train.js'
import { bush, tree } from './trees.js'

const PLACES = {
  tower: [10, 158], hall: [35, 65], media: [134, -4], programming: [87, 241],
  machine: [223, 90], studio: [212, 264], station: [297, 173], [NEW]: [168, 334],
}

const TREES = [
  [4, 128, 'gold', 9], [-10, 146, 'fir', 9], [24, 126, 'green', 8], [44, 134, 'rust', 8],
  [10, 40, 'fir', 10], [18, 62, 'gold', 10], [22, 84, 'green', 9], [14, 106, 'rust', 9], [40, 20, 'fir', 9], [62, 30, 'green', 10], [84, 14, 'gold', 9],
  [104, -4, 'fir', 10], [120, 14, 'rust', 9], [132, 60, 'gold', 9], [122, 58, 'green', 8], [118, -20, 'fir', 9], [96, -14, 'fir', 8], [70, 8, 'fir', 9], [52, 4, 'rust', 8], [30, 28, 'fir', 8], [-4, 66, 'fir', 9], [-14, 84, 'gold', 8], [-22, 104, 'fir', 9], [-34, 116, 'green', 9], [226, -20, 'gold', 9], [240, 10, 'green', 9], [258, 14, 'fir', 9],
  [198, 20, 'green', 9], [206, 50, 'rust', 10], [186, 58, 'gold', 7], [214, -14, 'fir', 9], [232, 40, 'fir', 10], [262, -22, 'fir', 9], [276, -8, 'rust', 9], [290, 20, 'fir', 9], [304, 48, 'gold', 9], [246, 62, 'gold', 9], [262, 40, 'green', 9], [280, 60, 'rust', 8],
  [292, 96, 'fir', 9], [300, 130, 'green', 9], [306, 154, 'gold', 7],
  [62, 214, 'green', 9], [72, 262, 'rust', 9], [66, 290, 'fir', 9], [100, 302, 'gold', 9], [120, 296, 'green', 7], [46, 236, 'gold', 8],
  [180, 206, 'gold', 9], [200, 236, 'green', 9], [186, 250, 'rust', 8], [224, 214, 'green', 8], [262, 206, 'gold', 9], [246, 246, 'fir', 8],
  [122, 200, 'rust', 8], [112, 214, 'green', 7], [190, 130, 'green', 8], [208, 146, 'gold', 7],
  [312, 284, 'green', 9], [300, 318, 'rust', 8], [316, 308, 'fir', 8],
  [198, 306, 'fir', 8], [150, 306, 'gold', 7], [228, 336, 'green', 8], [250, 330, 'rust', 8], [270, 322, 'gold', 7], [214, 380, 'fir', 9], [180, 388, 'green', 8],
]
const BUSHES = [[48, 112], [56, 114], [100, 114], [108, 112], [188, 44], [190, 34], [146, 238], [146, 228], [282, 100], [282, 112], [208, 268], [206, 280], [292, 238], [292, 246], [66, 178], [50, 196]]
const LAMPS = [[128, 158], [194, 180], [172, 136], [150, 202], [240, 158], [298, 160], [90, 150], [171, 250]]

/** Rounds that students walk: corners of the way, a speed, and where along it they start. */
const WALKS = [
  { n: 1, way: [[158, 40], [158, 148], [138, 148], [138, 166], [60, 166]], speed: 11, from: 70 },
  { n: 4, way: [[164, 290], [164, 192], [184, 192], [184, 172], [286, 172], [286, 240]], speed: 13, from: 90 },
  { n: 2, way: [[77, 122], [77, 171], [140, 171], [140, 189], [180, 189], [180, 168], [248, 168], [248, 146]], speed: 10, from: 150 },
  { n: 7, way: [[290, 300], [290, 170], [320, 170]], speed: 12, from: 30 },
]
const STANDING = [[5, 176, 152], [10, 181, 148], [3, 150, 192], [6, 340, 200], [9, 338, 214], [8, 90, 134], [11, 212, 192], [0, 161, 330]]

/** Where someone is after going this far along the way and back again. */
function along(way, far) {
  const legs = way.slice(1).map((p, i) => Math.abs(p[0] - way[i][0]) + Math.abs(p[1] - way[i][1]))
  const whole = legs.reduce((a, b) => a + b)
  const back = far % (whole * 2) > whole
  let d = back ? whole * 2 - (far % (whole * 2)) : far % (whole * 2)
  let i = 0
  while (d > legs[i]) d -= legs[i++]
  const [[ax, ay], [bx, by]] = [way[i], way[i + 1]]
  const k = d / legs[i]
  const right = bx - ax - (by - ay) > 0
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, flip: right === back }
}

function lamp(b, x, y, z) {
  b.wire([x, y, z], [x, y, z + 15], '#4a4555')
  b.crown(x, y, z + 17, 2.4, ['#fff6d0', '#ffe9a0', '#ffd98a', '#e8b23c'])
}

function furnish(b) {
  b.wire([148, 82, 0], [148, 82, 44], '#fffaf0')
  TREES.forEach(([x, y, kind, size]) => tree(b, x, y, kind, size))
  BUSHES.forEach(([x, y], i) => bush(b, x, y, i % 5 === 4 ? 'rust' : 'green'))
  LAMPS.forEach(([x, y]) => lamp(b, x, y, 0))
  // The fountain on the square.
  const [x, y] = SQUARE
  b.tube(x, y, 0, 12, 4, (k) => (k < 0.2 ? '#f4ebda' : '#d8cdbd'), (u, v) => (Math.hypot(u - 12, v - 12) > 10 ? '#fffaf0' : (u + v * 2) % 7 < 2 ? '#c6e4da' : '#6fb0b4'))
  b.tube(x, y, 4, 2.4, 7, '#efe3d0')
  // Somebody has a blanket on the grass.
  b.sheet(204, 188, 0.3, 12, 9, (u, v) => ((u >> 1) + (v >> 1)) % 2 ? '#d8503f' : '#fff3d6')
  b.box(206, 190, 0.3, 3, 3, 3, { l: '#a4673c', t: '#c98d55' })
  b.tube(x, y, 11, 5, 2, '#f4ebda', '#a9d3d0')
  for (const [i, j] of [[-34, -13], [13, -35], [24, 20]]) b.box(x + i, y + j, 2, 11, 4, 2, { l: '#a4673c', t: '#c98d55' })
  // Bicycles, always where they are not in anybody's way.
  const paint = ['#d8443c', '#3a86a8', '#e8b23c', '#5a8f5e']
  const bikes = [[150, 262], [150, 270], [150, 278], [230, 143], [237, 143], [286, 270], [283, 276], [122, 122], [128, 122]]
  bikes.forEach(([i, j], n) => b.figure(BICYCLE, { k: '#3a3340', r: paint[n % 4] }, i, j))
}

function platform(b) {
  const edge = TRACK - 9
  b.box(edge - 13, 120, 0, 13, 250, 3, { l: '#b9aca6', r: '#a99c98', t: (u) => (u > 9 && u < 12 ? '#fff6dc' : u === 12 ? '#cfc3b8' : '#ddd0c0') })
  for (const y of [236, 262]) lamp(b, edge - 6, y, 3)
  // Where the train goes from here.
  for (const i of [-6, 6]) b.wire([303 + i, 256 - i, 0], [303 + i, 256 - i, 14], '#4a4555')
  b.figure(BOARD, { w: '#ffffff', b: '#2f5d94' }, 304, 257, 13)
}

/** Leaves lie under the trees that have begun to lose them. */
const FALLING = TREES.filter(([, , kind]) => kind === 'gold' || kind === 'rust')
function fallen(x, y, sx, sy) {
  if (noise(sy, sx) < 0.84) return null
  const tree = FALLING.find(([tx, ty, , size]) => Math.hypot(tx - x, ty - y) < size * 1.1)
  return tree ? (tree[2] === 'gold' ? '#e0a93f' : '#cf6d3c') : null
}

/** Builds the whole picture once. `isNew` puts up the scaffolding, where there is otherwise a pond. */
export function newCampus(isNew) {
  const world = newWorld(PICTURE.w, PICTURE.h)
  world.ground((x, y, sx, sy) => fallen(x, y, sx, sy) ?? groundAt(x, y, sx, sy, !isNew))
  const names = [...BUILDINGS.map((b) => b.id), STATION.id]
  names.filter((id) => PLACES[id] && (id !== NEW || isNew)).forEach((id) => {
    world.place(names.indexOf(id) + 1, ...PLACES[id], (b) => (id === NEW ? houses.scaffold(b) : houses[id](b)))
  })
  world.place(0, 0, 0, (b) => { furnish(b); platform(b) })
  world.place(names.indexOf(STATION.id) + 1, TRACK - 6, 172, train)
  world.finish()

  const { w, depth } = world
  const leds = []
  const bulbs = []
  for (let i = 0; i < world.px.length; i++) {
    if (world.id[i] === names.indexOf('machine') + 1 && (world.px[i] === hex('#59e08a') || world.px[i] === hex('#ffb84d'))) leds.push(i)
    if (world.id[i] === names.indexOf('media') + 1 && world.px[i] === hex('#fff2b0')) bulbs.push(i)
  }

  const life = (t, px) => {
    const stand = (map, colours, x, y, z = 0, flip = false) => {
      const mirrored = flip ? map.map((r) => [...r].reverse().join('')) : map
      figurePixels(mirrored, w / 2 + x - y, (x + y) / 2 - z, (sx, sy, letter, up) => {
        const i = sy * w + sx
        if (sx >= 0 && sx < w && px[i] && x + y + z + up + 2 > depth[i]) px[i] = hex(colours[letter])
      })
    }
    const shadow = (x, y, wide) => {
      const [sx, sy] = [Math.floor(w / 2 + x - y), Math.floor((x + y) / 2)]
      for (let k = 0; k < wide; k++) for (const j of [0, 1]) {
        const i = (sy + j) * w + sx + k + j
        if (px[i] && x + y + 3 > depth[i]) px[i] = tint(px[i], [0.7, 0.66, 0.82])
      }
    }
    WALKS.forEach(({ n, way, speed, from }) => {
      const { x, y, flip } = along(way, from + t * speed)
      const who = student(n)
      shadow(x, y, 7)
      stand(who.maps[Math.floor(t * 5) % 2], who.colours, x, y, 0, flip)
    })
    STANDING.forEach(([n, x, y], i) => {
      const who = student(n)
      const z = x > 320 ? 3 : 0
      shadow(x - z, y - z, 7)
      stand(who.maps[0], who.colours, x, y, z, i % 2 === 1)
    })
    if (!isNew) {
      [[0, 0], [11, 2], [-6, 12]].forEach(([dx, dy], i) => {
        const drift = Math.sin(t * 0.5 + i * 2) * 5
        stand(DUCK, i === 1 ? { w: '#cdb39a', g: '#8a6a50', o: '#e8963c' } : { w: '#f4efe4', g: '#3f7a5a', o: '#e8963c' }, POND[0] + dx + drift, POND[1] + dy - drift, 0, Math.cos(t * 0.5 + i * 2) < 0)
      })
    }
    stand(FLAG[Math.floor(t * 6) % FLAG.length], { r: '#d23a3a', w: '#fffaf0', b: '#2a3f7a' }, 156, 82, 35)
    const beat = Math.floor(t * 4)
    if (t) leds.forEach((i) => { if ((i * 7 + beat) % 5 < 2) px[i] = hex('#1c2440') })
    if (t) bulbs.forEach((i) => { if ((i + beat) % 2) px[i] = hex('#c98d55') })
  }
  return { w, h: world.h, px: world.px, id: world.id, names, life }
}
