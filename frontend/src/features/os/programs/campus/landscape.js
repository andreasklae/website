// What goes by the train between the campus and Berlin: hills and a fjord, a bridge over the
// sound, flat fields with windmills, and the first roofs of the city.
import { hex, noise } from './color.js'
import { tvTower } from './landmarks.js'
import { PICTURE } from './buildings.js'
import { newPen } from './pen.js'
import { trainSide } from './train.js'

export const STOPS = ['Oslo', 'Gothenburg', 'Copenhagen', 'Hamburg', 'Berlin']

const { w: W, h: H } = PICTURE
const LONG = 1500
const [LAND, RAILS] = [196, 254]

function sky() {
  const p = newPen(W, H, '#000000')
  p.fade(0, 0, W, 210, ['#5f8fc4', '#8fb4d0', '#c9d0c8', '#f7d9ae', '#ffc48f'])
  p.oval(300, 140, 20, 20, '#fff6d4')
  for (const [x, y, w] of [[30, 48, 80], [52, 42, 40], [190, 70, 96], [216, 64, 44], [330, 34, 66], [120, 112, 70]]) { p.rect(x, y, w, 3, '#fbe9d0'); p.rect(x + 7, y - 3, w - 20, 3, '#fff8ea'); p.rect(x + 10, y + 3, w - 12, 1, '#c4b4bc') }
  return p
}

/** Hills that sink to nothing as we come south, and the tower at the end of it all. */
function far() {
  const p = newPen(900, H)
  p.each(0, 60, 900, 180, (x, y) => {
    const high = Math.max(6, (1 - x / 520) * 88) * (0.72 + 0.2 * Math.sin(x * 0.03) + 0.12 * Math.sin(x * 0.083 + 1))
    const v = y + 60 - (LAND + 4 - high)
    return v < 0 ? null : v < 3 + noise(x >> 1) * 7 && high > 58 ? '#f4ece4' : noise(x >> 1, y >> 1) > 0.86 ? '#8399b0' : x % 60 < 30 ? '#91a6ba' : '#8a9fb6'
  })
  tvTower(p, 812, LAND + 4, 0.62, { shaft: '#8f7fa4', ball: '#dcbcc0', lit: '#ffe9d4', mast: '#d8504a' })
  for (let i = 0; i < 24; i++) p.rect(676 + i * 10, LAND - 8 - noise(i) * 30, 11, 60, noise(i, 1) > 0.5 ? '#a58cab' : '#b498ae')
  return p
}

function house(p, x, y, wall, roof) {
  p.rect(x, y - 13, 22, 13, wall); p.rect(x + 18, y - 13, 4, 13, '#5b3a48')
  p.poly([[x - 2, y - 13], [x + 5, y - 22], [x + 19, y - 22], [x + 25, y - 13]], roof)
  p.rect(x + 3, y - 9, 4, 5, '#ffe9a8'); p.rect(x + 11, y - 9, 4, 5, '#ffe9a8')
}

function near() {
  const p = newPen(LONG, H)
  const water = (x) => x > 330 && x < 800
  p.each(0, LAND - 14, LONG, H - LAND + 14, (x, v) => {
    const y = v + LAND - 14
    if (water(x)) return y < LAND + 6 ? null : noise(x >> 3, y) > 0.86 ? '#ffe9c4' : noise(x >> 2, y) > 0.5 ? '#5f9ab0' : '#558ea6'
    const top = LAND + Math.sin(x * 0.02) * 6 * (x < 330 ? 1 : 0.3)
    if (y < top) return null
    const band = Math.floor((y - top) / 9 + x / 240)
    if (x > 800 && x < 1240) return ['#e8c45f', '#b4b858', '#dcb04c', '#9aa94e'][band % 4]
    return noise(x, y) > 0.9 ? '#b9c062' : x > 1240 ? '#9a9a70' : ['#9aa94e', '#8b9c49'][band % 2]
  })
  for (let i = 0; i < 46; i++) {
    const [x, y] = [i * 7.4 + noise(i) * 5, LAND + 10 + noise(i, 2) * 26]
    const size = 7 + noise(i, 3) * 6
    for (let k = 0; k < 4; k++) p.poly([[x, y - size * 3 + k * size * 0.5], [x - size * (0.35 + k * 0.17), y - size * 1.7 + k * size * 0.5], [x + size * (0.35 + k * 0.17), y - size * 1.7 + k * size * 0.5]], (u) => (u < x ? '#4d7d53' : '#2f5a4c'))
    p.rect(x - 1, y - 2, 2, 4, '#6b4a3c')
  }
  house(p, 118, LAND + 40, '#c14a3e', '#54505f'); house(p, 226, LAND + 34, '#e8b45a', '#7a4238'); house(p, 296, LAND + 44, '#c14a3e', '#54505f')
  // The bridge, with its cables.
  for (const x of [470, 660]) {
    p.rect(x, 78, 5, 170, '#e4dcd4'); p.rect(x + 4, 78, 2, 170, '#a08f9c')
    for (let i = 1; i < 8; i++) { p.line(x + 2, 82 + i * 5, x + 2 - i * 12, 236, '#f4ebda'); p.line(x + 3, 82 + i * 5, x + 3 + i * 12, 236, '#c9b8bc') }
  }
  for (const [x, c] of [[384, '#fffaf0'], [590, '#d8504a'], [742, '#fffaf0']]) { p.poly([[x, 214], [x + 9, 192], [x + 9, 214]], c); p.poly([[x + 11, 214], [x + 11, 188], [x + 22, 214]], c); p.poly([[x - 2, 216], [x + 24, 216], [x + 19, 221], [x + 3, 221]], '#5b3a48') }
  // Windmills, new and old.
  for (const [x, k] of [[850, 1], [930, 0.8], [1090, 1.1], [1180, 0.8]]) {
    const top = LAND + 8 - 80 * k
    p.rect(x, top, 2, 84 * k, '#ffffff'); p.rect(x + 1, top, 1, 84 * k, '#b9a9b4')
    for (const a of [0.4 + x, 2.49 + x, 4.59 + x]) p.line(x + 1, top, x + 1 + Math.cos(a) * 30 * k, top + Math.sin(a) * 30 * k, '#ffffff', 2)
  }
  p.poly([[1004, LAND + 26], [1010, LAND - 12], [1024, LAND - 12], [1030, LAND + 26]], (x) => (x < 1016 ? '#c98d74' : '#8f5a58')); p.poly([[1007, LAND - 12], [1017, LAND - 22], [1027, LAND - 12]], '#54405c')
  p.line(996, LAND - 34, 1038, LAND + 6, '#fff0d8', 3); p.line(1038, LAND - 34, 996, LAND + 6, '#fff0d8', 3)
  house(p, 1052, LAND + 32, '#f0dcc0', '#b5543c'); house(p, 896, LAND + 36, '#c9785a', '#8a4438')
  for (let i = 0; i < 14; i++) {
    const [x, high] = [1236 + i * 20, 34 + noise(i, 6) * 42]
    p.each(x, LAND + 34 - high, 21, high + 10, (u, v) => (v < 2 ? '#c1604a' : u > 17 ? '#8a6480' : v % 9 > 3 && v % 9 < 8 && u % 6 > 1 && u % 6 < 5 ? (noise(u / 6 + i * 4, v / 9) > 0.5 ? '#ffe09a' : '#6a5a84') : ['#e8c8a4', '#d9a894', '#f0dcc0'][i % 3]))
  }
  return p
}

/** The line itself, which repeats: ballast, rails and the poles that flash past. */
function line() {
  const p = newPen(208, H)
  p.each(0, RAILS, 208, H - RAILS, (x, y) => {
    if (y < 2) return '#f0e4dc'
    if (y === 2) return '#6d6474'
    if (y < 8) return x % 13 < 7 ? '#6d4c42' : '#93807a'
    return y < 14 ? ['#a08c80', '#b09c8c', '#8a766e'][Math.floor(noise(x, y) * 3)] : noise(x, y) > 0.82 ? '#c4c468' : noise(x >> 1, y >> 1) > 0.5 ? '#8b9c49' : '#7d8f45'
  })
  for (let i = 0; i < 7; i++) {
    const [x, r] = [18 + i * 28 + noise(i, 4) * 10, 8 + noise(i, 2) * 7]
    p.oval(x, 304 - noise(i, 5) * 6, r * 1.3, r, (u, v) => {
      const light = noise(Math.floor(u * r / 2), Math.floor(v * r / 2)) * 0.7 - u * 0.4 - v * 0.9
      return light > 0.95 ? '#a8bd58' : light > 0.35 ? '#7f9f49' : light > -0.1 ? '#5f8344' : '#466a42'
    })
  }
  p.rect(100, 150, 4, 110, '#4a4555'); p.rect(100, 150, 1, 110, '#8d8498'); p.rect(74, 158, 28, 2, '#4a4555')
  p.each(0, 166, 208, 1, () => '#4a4555')
  return p
}

/** Everything the journey is made of, and `draw`, which puts it at a point between 0 and 1. */
export function newJourney(homeward) {
  const back = sky()
  const layers = [far(), near(), line()]
  const train = newPen(W, 32)
  trainSide(train, 0, 2, 296)
  const lay = (frame, layer, shift, y0 = 0) => {
    for (let y = 0; y < layer.h; y++) {
      for (let x = 0; x < W; x++) {
        const c = layer.px[y * layer.w + (((x + shift) % layer.w) + layer.w) % layer.w]
        if (c) frame[(y + y0) * W + x] = c
      }
    }
  }
  const draw = (k, frame) => {
    // Away from the platform gently, and gently in to the next.
    const eased = k * k * (3 - 2 * k)
    const at = homeward ? 1 - eased : eased
    frame.set(back.px)
    lay(frame, layers[0], Math.round(at * (layers[0].w - W)))
    lay(frame, layers[1], Math.round(at * (LONG - W)))
    lay(frame, layers[2], Math.round(at * 3120))
    const top = RAILS - 28 + (Math.floor(at * 60) % 9 === 0 ? 1 : 0)
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 296; x++) {
        const c = train.px[y * W + (homeward ? 295 - x : x)]
        if (c) frame[(top + y - 2) * W + 60 + x] = c
      }
    }
    for (let x = 60; x < 350; x++) if (noise(x) > 0.2) frame[(RAILS + 3) * W + x] = hex('#4a3a44')
  }
  return { w: W, h: H, draw }
}
