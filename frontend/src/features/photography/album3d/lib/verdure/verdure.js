import * as birds from './birds.js'
import { Cartoon, WIDTH, clamp, rngFrom } from './brush.js'
import {
  BARK, BLUE, GOLD, GREEN, OLIVE, addLimb, bough, faded, leaf, rosette,
} from './foliage.js'
import {
  EARTH, bridge, flower, ground, hillTown, horizon, rock, ruins, sky, town, tuft, water,
} from './landscape.js'

// What is on the wall: a verdure after the hanging that used to be there, with
// its trees, its river, its two towns and its birds, drawn so that the right
// edge carries on into the left. The grove of oaks stands across the join.
//
// Units are 2500 to the repeat and 1000 from ceiling (0) to floor (1000).

const HAZE = '#dcbf90'

/** Several boughs of the same tree. Each is [x, y, rx, ry, light?]. */
function crown(cartoon, rng, boughs, kind, size, ramp, options = {}) {
  for (const [x, y, rx, ry, light = 0] of boughs) {
    bough(cartoon, rng, { x, y, rx, ry, kind, size, ramp, light, ...options })
  }
}

/** Twigs: a thin limb from the wood to the heart of a bough. */
function twigs(cartoon, list, w = 9, ramp = BARK) {
  for (const pts of list) addLimb(cartoon, pts, w, 2.2, ramp)
}

/** A tree a long way off: a little trunk and hazy leaves. */
function farTree(cartoon, rng, x, y, h, ramp, { wide = 0.62, size = 13, light = 0.4 } = {}) {
  const w = h * wide
  addLimb(cartoon, [[x, y], [x + 2, y - h * 0.4], [x - 3, y - h * 0.8]], h * 0.05 + 2, 2, faded(BARK, HAZE, 0.25))
  addLimb(cartoon, [[x + 1, y - h * 0.3], [x + w * 0.25, y - h * 0.6]], h * 0.03 + 1, 1.5, faded(BARK, HAZE, 0.25))
  const b = [[-0.22, -0.42, 0.26, 0.13], [0.26, -0.45, 0.26, 0.13], [0, -0.62, 0.36, 0.17], [-0.12, -0.84, 0.24, 0.15], [0.14, -0.78, 0.22, 0.14]]
  crown(cartoon, rng, b.map(([dx, dy, rx, ry]) => [x + dx * w * 1.5, y + dy * h, rx * w * 1.45, ry * h]), 'ash', size, ramp, { light, solid: 0.5 })
}

/** Broad ribbed leaves close to the eye, in a clump. */
function clump(cartoon, x, y, r, ramp, n = 11, kind = 'acanthus') {
  cartoon.add(x - r * 1.3, x + r * 1.3, (ctx, rng) => {
    const all = Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * Math.PI * 1.25 + (rng() - 0.5) * 0.25
      return { a, l: r * (0.75 + rng() * 0.4) * (0.8 + 0.2 * Math.abs(Math.sin(a))) }
    }).sort((p, q) => q.l - p.l)
    for (const { a, l } of all) leaf(ctx, rng, kind, x + Math.cos(a) * r * 0.08, y + rng() * r * 0.06, a, l, ramp, 1.2 + rng() * 2, 0.95 + rng() * 0.3)
  })
}

/** A tall stem with paired leaves and a head of pink flowers. */
function stem(cartoon, x, y, h, lean, ramp, size = 34) {
  const pts = [[x, y], [x + lean * 0.3, y - h * 0.45], [x + lean, y - h]]
  addLimb(cartoon, pts, 5, 1.8, ['#2f3a28', '#4c5535', '#6f7043', '#96905a', '#c1b57d', '#dccf9b'])
  const pad = Math.abs(lean) + size * 1.6
  cartoon.add(x - pad, x + pad, (ctx, rng) => {
    const n = Math.round(h / (size * 0.62))
    for (let i = 0; i < n; i++) {
      const t = (i + 0.4) / n
      const px = x + lean * (0.6 * t + 0.4 * t * t) * 0.95, py = y - h * t
      const l = size * (1.15 - t * 0.55)
      for (const s of [-1, 1]) {
        leaf(ctx, rng, 'acanthus', px, py, -Math.PI / 2 + s * (0.85 + rng() * 0.5), l * (0.85 + rng() * 0.3), ramp, 1.2 + rng() * 2.2, 0.9)
      }
    }
    for (let i = 0; i < 6; i++) {
      flower(ctx, rng, x + lean + (rng() - 0.5) * size * 1.1, y - h - (rng() - 0.35) * size * 0.8, size * (0.24 + rng() * 0.12))
    }
  })
}

/** A low bush of flowers and small leaves. */
function posy(cartoon, x, y, r, ramp = OLIVE) {
  cartoon.add(x - r * 1.5, x + r * 1.5, (ctx, rng) => {
    for (let i = 0; i < 12; i++) {
      rosette(ctx, rng, 'laurel', x + (rng() - 0.5) * r * 1.8, y - rng() * r * 0.8, r * 0.42, ramp, 1 + rng() * 2, -Math.PI / 2, Math.PI * 1.3, 6)
    }
    for (let i = 0; i < 9; i++) flower(ctx, rng, x + (rng() - 0.5) * r * 1.9, y - r * (0.25 + rng() * 0.85), r * (0.11 + rng() * 0.06))
  })
}

export function drawVerdure() {
  const c = new Cartoon()
  const rng = rngFrom(1746)

  // ------------------------------------------------------------ far away ----
  sky(c)
  const far = faded(EARTH, HAZE, 0.62), middle = faded(EARTH, HAZE, 0.34), near = EARTH

  const farHill = horizon(676, [[2, 12, 0.4], [5, 6, 2], [9, 3, 1]])
  ground(c, 0, WIDTH, farHill, 800, far, { step: 125, hatchLength: 80 })
  // The right-hand hill, with its town.
  const bluff = (x) => 712 - 92 * clamp((x - 1950) / 120, 0, 1) ** 1.4 - 34 * Math.exp(-(((x - 2190) / 90) ** 2)) + 5 * Math.sin(x / 23) + 3 * Math.sin(x / 9)
  ground(c, 1900, 2560, bluff, 800, faded(EARTH, HAZE, 0.5), { step: 97, hatchLength: 50 })
  hillTown(c, 2064, 622, 0.32)
  bridge(c, 1908, 752, 170, 7, 0.05)
  ruins(c, 500, 702, 1)
  ruins(c, 398, 704, 0.7, 0.5)
  water(c, 380, 720, horizon(702, [[7, 2, 0]]), horizon(752, [[5, 4, 1]]), { deep: 0.12 })

  // --------------------------------------------------------- middle ground ---
  const rise = (x) => 742 - 74 * Math.exp(-(((x - 990) / 210) ** 2)) + 6 * Math.sin(x / 31) + 3 * Math.sin(x / 13)
  ground(c, 560, 1480, rise, 860, middle, { step: 115, hatchLength: 70 })
  town(c, 896, 668, 1.22, 0.08)
  const gold = faded(GOLD, '#e6cd9c', 0.12)
  farTree(c, rng, 800, 738, 280, gold, { wide: 0.56, size: 21 })
  farTree(c, rng, 556, 716, 126, faded(GOLD, HAZE, 0.25), { wide: 0.7, size: 13 })
  farTree(c, rng, 916, 758, 104, gold, { wide: 1.1, size: 16 })
  farTree(c, rng, 1040, 744, 82, gold, { wide: 1.1, size: 14 })
  farTree(c, rng, 716, 742, 74, faded(GREEN, HAZE, 0.3), { wide: 1.1, size: 12 })
  // The dark little wood on the far bank.
  for (const [x, h, r] of [[2090, 118, GREEN], [2132, 142, OLIVE], [2176, 128, BLUE], [2220, 138, OLIVE], [2262, 116, GREEN]]) {
    farTree(c, rng, x, 776, h, faded(r, HAZE, 0.22), { wide: 0.62, size: 14, light: 0.5 })
  }

  // Whatever the banks leave open is still ground.
  ground(c, 0, WIDTH, horizon(790, [[3, 6, 1], [8, 4, 0]]), 1001, middle, { step: 100, hatchLength: 70 })

  // The river comes over a sill of stones on the left and round a bend at right.
  const bank = (x) => 772 + 5 * Math.sin(x / 40) + 3 * Math.sin(x / 17)
  water(c, 1950, 2620, (x) => bank(x) + clamp((x - 2440) / 160, 0, 1) * 70, horizon(866, [[4, 5, 1]]), { deep: 0.6 })
  water(c, 400, 1230, (x) => 800 + 5 * Math.sin(x / 90) + clamp((590 - x) / 130, 0, 1) * 70, horizon(985, [[4, 5, 0]]), { deep: 0.62 })
  water(c, 548, 716, (x) => 750 + 3 * Math.sin(x / 20) + 62 * Math.min(1, Math.abs((x - 634) / 82)) ** 5, (x) => 814 + 3 * Math.sin(x / 30), { deep: 0.15 })
  c.add(550, 700, (ctx, r) => {
    for (const [fill, n] of [['#8fa59d', 60], ['#ded3b0', 90], ['#5f7f86', 26]]) {
      ctx.beginPath()
      for (let i = 0; i < n; i++) {
        const x = 566 + r() * 116, y = 772 + r() * 38, h = 14 + r() * 22
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + 5, y + h * 0.4, x + 5, y + h)
        ctx.lineTo(x + 7, y + h)
        ctx.quadraticCurveTo(x + 7, y + h * 0.3, x + 1.6, y)
      }
      ctx.fillStyle = fill
      ctx.fill()
    }
  })
  for (const [x, w, h] of [[572, 34, 30], [606, 30, 38], [638, 34, 31], [674, 32, 36], [704, 30, 28]]) rock(c, x, 808, w, h, faded(EARTH, HAZE, 0.25).slice(1))
  const shelf = (x) => 812 - 46 * Math.exp(-(((x - 1130) / 260) ** 2)) + 6 * Math.sin(x / 27) + clamp((900 - x) / 160, 0, 1) * 44
  ground(c, 770, 1420, shelf, 882, faded(near, HAZE, 0.14), { step: 93 })
  for (const [x, y, w, h] of [[846, 868, 46, 30], [906, 850, 34, 24], [1010, 872, 40, 30], [758, 852, 30, 20], [930, 912, 58, 42]]) rock(c, x, y, w, h)

  // ------------------------------------------------- the near bank, trees ---
  const brow = (x) => {
    const lap = ((x % WIDTH) + WIDTH) % WIDTH
    // Low where the river is, high to either side of it.
    const river = clamp((lap - 470) / 110, 0, 1) * clamp((1290 - lap) / 130, 0, 1)
    const rightRiver = clamp((lap - 1960) / 90, 0, 1) * clamp((2400 - lap) / 90, 0, 1)
    return 818 + river * 152 + rightRiver * 26 + 9 * Math.sin((lap / WIDTH) * Math.PI * 16) + 4 * Math.sin((lap / WIDTH) * Math.PI * 46)
  }
  const rustEarth = ['#3b281c', '#5a3b28', '#7a5236', '#966a44', '#b58a5d', '#cda676', '#dfc091']

  // Behind the grove, a lighter thicket seen between the trunks.
  crown(c, rng, [[40, 640, 110, 70], [170, 668, 100, 66], [420, 690, 80, 52], [2420, 676, 90, 60]], 'ash', 22, faded(GOLD, OLIVE[3], 0.25), { solid: 0.65 })
  crown(c, rng, [[100, 740, 110, 60], [260, 742, 90, 56], [430, 770, 60, 52, 0.5]], 'laurel', 30, faded(GREEN, HAZE, 0.1))
  crown(c, rng, [[1590, 560, 130, 100], [1660, 690, 120, 90], [1530, 720, 80, 80]], 'laurel', 32, OLIVE, { light: 0.2 })
  crown(c, rng, [[1850, 640, 72, 70, 0.8], [1900, 560, 70, 66, 0.6], [1820, 540, 66, 60], [1880, 470, 58, 52, 0.7]], 'ash', 24, faded(GREEN, GOLD[3], 0.22))
  addLimb(c, [[1868, 830], [1872, 730], [1856, 620]], 16, 6)
  crown(c, rng, [[1800, 762, 58, 44, 0.9], [1880, 776, 60, 40, 0.8], [1952, 792, 44, 30, 0.6]], 'ash', 19, faded(OLIVE, GOLD[4], 0.3))

  // The dark tree in the middle, and the bare pole beside it.
  addLimb(c, [[1286, 850], [1290, 720], [1306, 600], [1300, 470]], 17, 7, BARK, { rust: 0.8 })
  crown(c, rng, [
    [1390, 700, 80, 72], [1240, 640, 92, 74, 0.6], [1330, 590, 110, 76, 0.5], [1440, 600, 70, 80, -0.6], [1230, 540, 70, 60, 0.8],
    [1390, 480, 92, 84, -0.5], [1300, 470, 70, 62], [1350, 400, 70, 52, -0.2],
  ], 'ash', 30, GREEN, { solid: 0.8 })

  ground(c, 0, WIDTH, brow, 1001, rustEarth, { step: 100, hatchLength: 60 })
  rock(c, 460, 962, 190, 128, ['#3f2a1e', '#5f3e2b', '#7a5237', '#977049', '#b58f62'])
  rock(c, 1100, 930, 130, 90, ['#3a231a', '#5b3526', '#774630', '#935c3d', '#ae7c52'])
  rock(c, 2440, 948, 190, 120, ['#3f2a1e', '#5f3e2b', '#7a5237', '#977049', '#b58f62'])
  rock(c, 620, 1002, 150, 62)

  // The slender tree over the river: long level boughs with sky between them.
  twigs(c, [
    [[1156, 360], [1110, 250], [1030, 190], [930, 165], [850, 120]],
    [[1140, 240], [1200, 160], [1290, 120], [1350, 90]],
    [[1158, 380], [1220, 300], [1300, 262], [1390, 236]],
    [[1040, 192], [960, 230], [860, 236], [780, 262]],
    [[1132, 130], [1050, 70], [950, 50], [850, 40]],
    [[1156, 560], [1100, 500], [1070, 430], [1010, 390]],
  ], 13)
  addLimb(c, [[1152, 486], [1210, 470], [1262, 482], [1330, 476]], 17, 6, BARK)
  addLimb(c, [[1136, 880], [1150, 760], [1160, 620], [1152, 480], [1158, 330], [1128, 210], [1140, 80], [1132, -10]], 34, 12, BARK, { rust: 0.35 })
  crown(c, rng, [
    [900, 30, 120, 34], [1050, 40, 104, 40], [1190, 28, 100, 44], [800, 80, 76, 32, 0.4],
    [860, 132, 100, 34], [990, 128, 96, 40, 0.4], [1090, 170, 70, 36],
    [760, 236, 70, 32], [850, 262, 104, 38, 0.4], [962, 246, 86, 38], [900, 318, 88, 34], [1000, 330, 60, 30],
    [1290, 100, 92, 48, 0.4], [1360, 62, 80, 44], [1240, 190, 74, 36], [1330, 218, 88, 42, 0.4], [1400, 170, 60, 40],
    [1010, 392, 64, 34], [1088, 420, 50, 34, 0.4], [1050, 470, 56, 28],
  ], 'ash', 31, GREEN, { solid: 0, density: 0.8, light: 0.15 })
  crown(c, rng, [[1000, 792, 92, 52], [1090, 806, 80, 60, 0.4], [1040, 846, 84, 48, 0.5]], 'laurel', 36, GREEN, { light: 0.2 })
  crown(c, rng, [[1210, 690, 62, 40, 0.9], [1170, 640, 56, 36, 1]], 'ash', 28, GREEN)

  // The ringed trunk and the big blue tree.
  addLimb(c, [[1500, 930], [1498, 760], [1508, 600], [1526, 440], [1540, 300]], 40, 28, faded(BARK, '#c6a97c', 0.12))
  c.add(1470, 1560, (ctx, r) => {
    for (let k = 0; k < 11; k++) {
      const y = 452 + k * 38 + r() * 8, x = 1524 - (y - 440) * 0.075 + (y > 700 ? (y - 700) * 0.045 : 0)
      ctx.beginPath()
      ctx.moveTo(x - 17, y - 5)
      ctx.quadraticCurveTo(x, y + 3, x + 18, y - 4)
      for (let j = 6; j >= 0; j--) ctx.lineTo(x - 18 + j * 6, y + 9 + r() * 9)
      ctx.closePath()
      ctx.fillStyle = k % 3 ? '#4a3223' : '#7d4a2f'
      ctx.fill()
    }
  })
  addLimb(c, [[1600, 930], [1590, 800], [1570, 690], [1552, 600], [1560, 510], [1536, 400]], 42, 12, BARK, { rust: 0.4 })
  addLimb(c, [[1612, 880], [1640, 740], [1716, 650]], 26, 9, BARK)
  twigs(c, [[[1610, 420], [1540, 350], [1470, 320]], [[1690, 330], [1760, 260], [1830, 220]], [[1680, 300], [1640, 190], [1650, 90]]], 15)
  addLimb(c, [[1700, 540], [1780, 520], [1836, 470], [1850, 400]], 28, 10, BARK, { patches: 8 })
  addLimb(c, [[1700, 900], [1704, 760], [1690, 620], [1650, 500], [1596, 400], [1570, 300]], 74, 24, BARK, { patches: 46, rust: 0.2 })
  addLimb(c, [[1684, 600], [1694, 470], [1672, 350], [1690, 220]], 46, 16, BARK, { patches: 18 })
  crown(c, rng, [
    [1480, 70, 80, 74], [1610, 40, 110, 62, 0.4], [1750, 60, 96, 64], [1850, 130, 78, 60],
    [1450, 180, 78, 70, 0.3], [1560, 150, 100, 72, 0.5], [1690, 150, 104, 74, 0.2], [1800, 210, 92, 66, 0.4], [1930, 210, 78, 56],
    [1470, 300, 88, 70, 0.4], [1590, 262, 92, 62], [1740, 296, 100, 70, 0.4], [1880, 300, 96, 64, 0.2], [1990, 290, 60, 52],
    [1500, 390, 78, 46, 0.3], [1790, 390, 88, 56], [1900, 392, 76, 54, 0.4], [1980, 372, 46, 42],
  ], 'laurel', 48, BLUE, { light: 0.35, density: 1.05, solid: 0.7 })

  // Its foot is hidden in the same blue leaves.
  crown(c, rng, [
    [1770, 720, 74, 62], [1800, 800, 70, 62, 0.4], [1540, 846, 76, 52, 0.4], [1620, 830, 92, 66, 0.9], [1730, 850, 96, 72, 0.7],
    [1580, 900, 110, 58, 1], [1700, 920, 110, 56, 1], [1800, 900, 62, 60],
  ], 'laurel', 47, BLUE, { light: 0.5, density: 1.1 })

  // --------------------------------------------- the oaks across the join ---
  addLimb(c, [[2470, 440], [2400, 360], [2330, 330], [2240, 300]], 20, 5, BARK, { rust: 0.3 })
  addLimb(c, [[2476, 900], [2466, 740], [2480, 600], [2452, 460], [2470, 300]], 40, 18, BARK, { rust: 0.5 })
  addLimb(c, [[90, 560], [150, 470], [190, 360], [180, 240]], 34, 12, BARK, { rust: 0.8 })
  addLimb(c, [[92, 960], [100, 800], [74, 660], [96, 520], [60, 380], [70, 220]], 72, 22, BARK, { rust: 0.9, patches: 6 })
  addLimb(c, [[336, 560], [280, 470], [250, 360], [262, 230]], 36, 12, BARK, { rust: 0.8 })
  addLimb(c, [[306, 950], [330, 790], [314, 650], [344, 520], [330, 400], [370, 260], [360, 110]], 82, 20, BARK, { rust: 1, patches: 8 })
  // One bough has died back and reaches out over the river.
  addLimb(c, [[352, 420], [420, 270], [500, 226], [566, 168], [592, 96], [580, 44]], 26, 3, BARK)
  twigs(c, [[[420, 272], [400, 190], [440, 130]], [[566, 168], [548, 120], [560, 84]], [[500, 226], [580, 236], [640, 210]], [[590, 228], [650, 262], [672, 240]]], 9)
  crown(c, rng, [
    [2380, 60, 100, 60, 0.3], [2460, 150, 110, 66], [2330, 160, 84, 56, 0.4], [2250, 228, 86, 50, 0.3], [2400, 262, 110, 64, 0.4],
    [2210, 330, 72, 48], [2310, 372, 100, 58, 0.5], [2430, 390, 100, 70], [2200, 440, 66, 46, 0.3], [2320, 480, 94, 58], [2430, 520, 92, 66, 0.4],
    [2300, 566, 74, 46, 0.2], [2400, 640, 80, 56, 0.5],
  ], 'oak', 46, OLIVE, { light: 0.35, solid: 0.72 })
  crown(c, rng, [
    [40, 60, 120, 76], [180, 40, 120, 70, 0.4], [330, 60, 110, 72], [450, 90, 80, 66], [90, 170, 120, 78, 0.5], [230, 170, 110, 72],
    [360, 190, 92, 60, 0.2], [30, 290, 110, 72, 0.3], [160, 290, 118, 76, 0.7], [300, 300, 100, 66, 0.4], [440, 280, 72, 56],
    [70, 410, 112, 72, 0.5], [210, 410, 112, 70, 0.9], [380, 380, 100, 62, 0.2], [500, 360, 86, 56], [560, 420, 76, 52, 0.2],
    [40, 520, 96, 60], [160, 520, 90, 56, 0.6], [440, 470, 96, 58, 0.3], [540, 500, 70, 46], [450, 560, 96, 56, 0.3], [500, 620, 70, 46],
  ], 'oak', 54, OLIVE, { light: 0.4, solid: 0.72 })
  crown(c, rng, [[640, 196, 48, 26], [668, 246, 40, 28, 0.4], [590, 260, 36, 24]], 'oak', 34, OLIVE, { solid: 0, light: 0.5 })

  // ------------------------------------------------------------- the birds ---
  addLimb(c, [[330, 610], [390, 598], [450, 604]], 12, 5, BARK, { rust: 0.6 })
  birds.perch(c, birds.hawk, 402, 594, 1.15)
  birds.perch(c, birds.cockatoo, 1213, 466, 1.32)
  addLimb(c, [[1690, 300], [1720, 282], [1700, 272], [1660, 276]], 13, 5, BARK)
  birds.perch(c, birds.cockatoo, 1702, 268, 1.35)
  birds.perch(c, birds.parrot, 2290, 246, 1.1, { flip: true })
  addLimb(c, [[2360, 268], [2300, 252], [2240, 256]], 9, 4, BARK)
  addLimb(c, [[1666, 672], [1630, 650], [1590, 654], [1566, 646]], 9, 4, BARK)
  birds.perch(c, birds.parrot, 1590, 650, 0.85)
  birds.perch(c, birds.parrot, 1632, 648, 0.85, { flip: true })
  birds.perch(c, birds.eagle, 2064, 112, 1.1, { flip: true, turn: 0.12 })
  birds.perch(c, birds.dove, 724, 158, 0.95)
  birds.perch(c, birds.dove, 660, 592, 0.42)

  // --------------------------------------------------- close to the ground ---
  birds.perch(c, birds.swimmer, 978, 962, 1.05)
  birds.perch(c, birds.crane, 2196, 872, 0.62)
  birds.perch(c, birds.crane, 2262, 880, 0.5, { flip: true })
  for (const [x, y, h, n] of [[2040, 846, 40, 24], [2330, 850, 44, 26], [2130, 868, 26, 16], [724, 900, 30, 16], [1240, 936, 34, 18]]) tuft(c, x, y, h, n)

  birds.perch(c, birds.fowl, 1160, 978, 1.24)
  birds.perch(c, birds.fowl, 1382, 974, 1.24, { flip: true })

  // A broken stump with a pheasant on it, and another on the grass.
  addLimb(c, [[1856, 996], [1858, 910], [1850, 826]], 40, 26, BARK, { rust: 0.5 })
  addLimb(c, [[1862, 916], [1900, 896], [1950, 902]], 15, 6, BARK)
  birds.perch(c, birds.pheasant, 1910, 894, 1.02)
  birds.perch(c, birds.pheasant, 1722, 984, 1.05, { flip: true })

  const deepGreen = faded(BLUE, GREEN[2], 0.35)
  for (const [x, y, r, ramp, n] of [
    [30, 1004, 112, deepGreen, 12], [150, 1010, 92, OLIVE, 11], [246, 1006, 118, deepGreen, 13], [392, 1012, 96, BLUE, 11],
    [520, 1010, 74, GREEN, 9], [770, 1012, 84, OLIVE, 11], [846, 1012, 70, deepGreen, 9], [1096, 1012, 64, GREEN, 9],
    [1500, 1008, 112, deepGreen, 13], [1530, 1014, 80, BLUE, 10], [1984, 1010, 84, GREEN, 11], [2090, 1012, 70, OLIVE, 9],
    [2360, 1010, 92, deepGreen, 11], [2452, 1012, 80, GREEN, 10],
  ]) clump(c, x, y, r, ramp, n)
  for (const [x, y, r] of [[2010, 902, 46], [2090, 886, 36]]) {
    crown(c, rng, [[x, y - r * 0.5, r, r * 0.62, 0.5]], 'laurel', r * 0.62, deepGreen, { density: 1.2 })
  }
  stem(c, 62, 1000, 200, -26, deepGreen, 44)
  stem(c, 196, 1004, 236, 30, OLIVE, 46)
  stem(c, 402, 1004, 180, -14, deepGreen, 42)
  stem(c, 2384, 1004, 206, 18, deepGreen, 42)
  stem(c, 1474, 1000, 150, -16, GREEN, 36)
  for (const [x, y, r] of [[330, 1000, 44], [2196, 996, 52], [2284, 1000, 40], [1654, 1004, 30], [930, 1006, 26]]) posy(c, x, y, r)
  for (const [x, y] of [[2140, 960], [2030, 960], [1790, 1000], [2240, 938]]) tuft(c, x, y, 30, 14)

  return c
}
