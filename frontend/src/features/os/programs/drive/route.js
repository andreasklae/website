/** Metres of road in one segment, half the road's width, and where its guard rail stands. */
export const STEP = 4
export const ROAD = 5.5
export const RAIL = 7.4
/** Where the vehicles keep, either side of the yellow line. */
export const LANE = 2.9
/** The sharpest bend there is, in 1/m. */
export const SHARPEST = 0.0062

export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** The E10 out through Lofoten. It ends at Å, as the alphabet does, and here it turns and goes back. */
export const PLACES = ['SVOLVÆR', 'HENNINGSVÆR', 'LEKNES', 'RAMBERG', 'REINE', 'Å', 'MOSKENES', 'NUSFJORD', 'STAMSUND', 'KABELVÅG']

/**
 * What lies beside the road, as four points outwards from the shoulder.
 * On the fjord side: [metres out, metres up from the road, how far down to the sea (0 to 1)].
 * On the mountain side: [metres out, metres up from the road].
 */
const LANDS = {
  coast: {
    left: [[9, -0.2, 0], [12, 0, 0.45], [15.5, 0, 0.85], [18, 0, 1]], right: [[10, 0.3], [22, 4], [48, 16], [110, 46]],
    leftOf: ['grass', 'heath', 'rock', 'shore'], rightOf: ['grass', 'heath', 'moor', 'rock'],
  },
  cape: {
    left: [[8, -0.1, 0], [9.5, 0, 0.5], [11, 0, 0.9], [13, 0, 1]], right: [[8.5, 0.6], [12, 9], [26, 25], [80, 60]],
    leftOf: ['grass', 'rock', 'cliff', 'shore'], rightOf: ['grass', 'cliff', 'rock', 'moor'],
  },
  meadow: {
    left: [[14, 0, 0], [30, 0, 0.3], [52, 0, 0.85], [58, 0, 1]], right: [[14, 0.1], [32, 1], [64, 6], [130, 34]],
    leftOf: ['grass', 'hay', 'grass', 'shore'], rightOf: ['grass', 'hay', 'heath', 'moor'],
  },
  forest: {
    left: [[10, 0.2, 0], [22, 0.8, 0], [44, 0, 0.6], [60, 0, 1]], right: [[10, 0.3], [24, 2.5], [50, 9], [110, 34]],
    leftOf: ['moss', 'heath', 'moss', 'shore'], rightOf: ['moss', 'heath', 'moss', 'moor'],
  },
  village: {
    left: [[9, 0, 0], [15, 0, 0.35], [23, 0, 0.8], [26, 0, 1]], right: [[13, 0.1], [28, 1.6], [56, 12], [110, 42]],
    leftOf: ['grass', 'grass', 'rock', 'shore'], rightOf: ['grass', 'hay', 'heath', 'rock'],
  },
  bridge: {
    left: [[7.7, 0, 0], [7.7, -1.8, 0], [7.7, -1.8, 0], [7.7, -1.8, 0]], right: [[7.7, 0], [7.7, -1.8], [7.7, -1.8], [7.7, -1.8]],
    leftOf: ['deck', 'deck', 'deck', 'deck'], rightOf: ['deck', 'deck', 'deck', 'deck'],
  },
}
const copy = (points) => points.map((p) => [...p])
const smooth = (t) => t * t * (3 - 2 * t)
/** In over the first quarter, out over the last, so that a bend begins and ends straight. */
const swell = (t) => smooth(Math.min(1, Math.min(t, 1 - t) * 4))

/** Hand-laid for as long as most drives last; after that it goes on by itself. */
const LEGS = [
  ['coast', 'village', 'meadow', 'cape', 'tunnel', 'coast'],
  ['bridge', 'forest', 'cape', 'coast', 'tunnel', 'village'],
  ['coast', 'cape', 'meadow', 'bridge', 'cape', 'village'],
  ['tunnel', 'coast', 'bridge', 'forest', 'cape', 'coast'],
  ['cape', 'village', 'coast', 'tunnel', 'bridge', 'meadow'],
]

/**
 * The road, laid leg by leg as it is needed. Always the same road for the same seed.
 * Heights are metres above the fjord.
 */
export function layRoute(seed = 97) {
  const rand = seeded(seed)
  const between = (lo, hi) => lo + rand() * (hi - lo)
  const some = (...of) => of[Math.floor(rand() * of.length)]
  const segs = []
  const gates = []
  const moose = []
  const traffic = []
  let y = 5
  let land = 'coast'
  let slow = false
  const left = copy(LANDS.coast.left)
  const right = copy(LANDS.coast.right)

  const drift = (now, to, by) => now.forEach((p, i) => p.forEach((v, k) => { p[k] = v + (to[i][k] - v) * (by[k] ?? 1) }))

  /** A stretch with one bend and one climb. Both ease in and out, which is what makes stretches join. */
  const stretch = (n, { on = land, curve = 0, to = y, ...marks } = {}) => {
    const from = y
    // A short stretch does not climb as far as asked, or it would have to jump.
    to = from + Math.max(-n * 0.3, Math.min(n * 0.3, to - from))
    const before = land
    land = on
    // Off a bridge the mountain comes slowly, as a headland does.
    const by = before === 'bridge' || slow ? [0.12, 0.035] : [0.16, 0.16]
    slow = before === 'bridge'
    for (let k = 0; k < n; k++) {
      const i = segs.length
      drift(left, LANDS[on].left, [0.16, 0.16, 0.16])
      drift(right, LANDS[on].right, by)
      y = from + (to - from) * smooth(k / n)
      const roll = 0.8 + 0.25 * Math.sin(i * 0.05) + 0.15 * Math.sin(i * 0.13 + 2) + 0.16 * rand()
      // The old ground gives way to the new in patches, not at a line.
      const of = LANDS[before !== 'bridge' && k < 10 && rand() * 10 > k ? before : on]
      segs.push({
        i,
        y,
        curve: curve * swell(k / n),
        left: left.map(([x, up, down]) => [-x, (y + up) * (1 - down)]),
        right: right.map(([x, up], j) => [x, y + (up > 0 && j ? up * roll : up)]),
        leftOf: of.leftOf,
        rightOf: of.rightOf,
        grain: rand(),
        glow: 0,
        // Land growing out of the water, whose end can be seen.
        bank: on !== 'bridge' && right[3][0] > (segs[i - 1]?.right[3][0] ?? 1e9) + 1.5,
        things: [],
        ...marks,
      })
    }
    y = to
    return [segs.length - n, segs.length]
  }
  const every = (from, to, n, put) => { for (let i = Math.ceil(from); i < to; i += n) put(segs[Math.floor(i)], i) }
  const put = (seg, name, x, more) => {
    seg.things.push({ name, x, ...more })
    // How much lamplight falls on the road here.
    if (name === 'lamp') for (const s of segs.slice(seg.i - 1, seg.i + 2)) s.glow = Math.max(s.glow, s === seg ? 0.55 : 0.28)
  }
  const height = () => between(4, 20)
  const side = () => (rand() < 0.5 ? -1 : 1)
  /** Snow poles stand along the whole road, so that the plough can find it in January. */
  const poles = (from, to, { rail = true } = {}) => every(from, to, 1, (s) => {
    if (rail) s.rail = true
    if (s.i % 9 === 0) { put(s, 'pole', 7.1); put(s, 'pole', rail ? -7.9 : -7.1) }
  })
  const trees = (from, to, n, sides, names) => every(from, to, n, (s) => {
    for (const d of sides) if (rand() < 0.8) put(s, some(...names), d * between(10.5, d < 0 ? 20 : 42), { size: between(0.8, 1.25), flip: rand() < 0.5, solid: 0.7 })
  })
  const tufts = (from, to, sides = [1]) => every(from, to, 1, (s) => {
    for (const d of sides) put(s, some('tuft', 'tuft2'), d * between(8, d < 0 ? 13 : 30), { size: between(0.7, 1.3), flip: rand() < 0.5 })
  })
  const elk = (i) => {
    const from = side()
    put(segs[i - 42], 'mooseSign', 8.4, { solid: 0.4 })
    moose.push({ at: i * STEP, from })
  }

  const pieces = {
    coast() {
      const bend = side() * between(0.0018, 0.0032)
      const [a] = stretch(Math.round(between(34, 46)), { on: 'coast', curve: bend, to: height() })
      const [, b] = stretch(Math.round(between(34, 46)), { curve: -bend * between(0.6, 1.1), to: height() })
      poles(a, b)
      trees(a, b, 2, [1], ['birch', 'birch2', 'spruce', 'bush', 'stone'])
      tufts(a, b)
      every(a + 12, b, 29, (s) => put(s, some('boat', 'boat', 'islet'), -between(45, 110), { sea: true, flip: rand() < 0.5 }))
      if (rand() < 0.6) put(segs[a + 40], 'lighthouse', -38, { sea: true })
      if (rand() < 0.7) put(segs[a + 20], 'cabin', between(20, 27), { solid: 4 })
      put(segs[a + 8], some('limit', 'e10'), 8.6, { solid: 0.4 })
    },
    cape() {
      const bend = side() * between(0.0046, SHARPEST)
      const n = Math.round(between(46, 60))
      const [a] = stretch(18, { on: 'cape', to: y + 1 })
      const [from, b] = stretch(n, { curve: bend, to: Math.min(24, height()) })
      poles(a, b)
      // The arrows stand on the outside, where you would otherwise go.
      const out = -Math.sign(bend)
      every(from + 6, b - 8, 5, (s) => put(s, bend > 0 ? 'arrowRight' : 'arrowLeft', out * 8.7, { solid: out > 0 ? 0.6 : 0 }))
      every(a, b, 7, (s) => put(s, some('stone', 'bush', 'spruce'), between(15, 30), { size: between(0.7, 1.1) }))
      tufts(a, b)
      every(a + 9, b, 31, (s) => put(s, 'islet', -between(40, 90), { sea: true }))
    },
    village() {
      const [a, b] = stretch(Math.round(between(62, 78)), { on: 'village', curve: side() * between(0.0008, 0.0022), to: between(3.5, 7) })
      poles(a, b)
      every(a + 8, b - 4, 9, (s) => put(s, some('rorbu', 'rorbu', 'rorbu2'), -between(17, 20)))
      every(a + 12, b - 6, 14, (s) => put(s, some('cabin', 'house', 'rack', 'rack'), between(17, 21), { solid: 4 }))
      every(a + 3, b, 9, (s) => put(s, 'lamp', 8, { solid: 0.3 }))
      every(a + 20, b, 24, (s) => put(s, 'boat', -between(34, 60), { sea: true, flip: rand() < 0.5 }))
      put(segs[a + 24], 'flag', 11, { solid: 0.3 })
      put(segs[a + 2], 'limit', 8.6, { solid: 0.4 })
      trees(a + 6, b, 11, [1], ['birch', 'bush'])
      tufts(a, b)
    },
    meadow() {
      const bend = side() * between(0.0012, 0.0026)
      const [a] = stretch(44, { on: 'meadow', curve: bend, to: between(4, 9) })
      const [, b] = stretch(44, { curve: -bend, to: between(4, 9) })
      poles(a, b, { rail: false })
      every(a + 6, b, 5, (s) => put(s, 'bale', side() * between(11, 34), { solid: 1 }))
      every(a + 4, b, 8, (s) => { if (rand() < 0.8) put(s, 'sheep', side() * between(12, 24), { flip: rand() < 0.5, solid: 0.7 }) })
      put(segs[a + 26], 'barn', 24, { solid: 6 })
      put(segs[a + 50], 'rack', -18, { solid: 4 })
      put(segs[a + 68], 'cabin', 22, { solid: 4 })
      trees(a, b, 9, [-1, 1], ['birch', 'birch2', 'bush'])
      tufts(a, b, [-1, 1])
      elk(a + 58)
    },
    forest() {
      const bend = side() * between(0.0022, 0.0036)
      const [a] = stretch(48, { on: 'forest', curve: bend, to: height() })
      const [, b] = stretch(48, { curve: -bend, to: height() })
      poles(a, b, { rail: false })
      trees(a, b, 1.5, [-1, 1], ['spruce', 'spruce', 'spruce2', 'birch', 'birch2'])
      every(a, b, 4, (s) => put(s, some('bush', 'stone'), side() * between(9.5, 14), { size: between(0.6, 0.9) }))
      elk(a + 62)
    },
    bridge() {
      const n = Math.round(between(36, 44))
      const bend = side() * between(0.0006, 0.0016)
      const [on] = stretch(24, { to: Math.max(4, Math.min(8, y)) })
      const low = y
      poles(on, on + 24)
      const [a] = stretch(n, { on: 'bridge', curve: bend, to: low + 13, bridge: true, rail: true, railRight: true })
      const [, b] = stretch(n, { curve: bend, to: low, bridge: true, rail: true, railRight: true })
      segs[a + Math.round(n * 0.62)].tower = true
      segs[a + Math.round(n * 1.38)].tower = true
      every(a + 6, b - 4, 11, (s) => put(s, 'lamp', 8))
      every(a + 10, b, 17, (s) => put(s, some('boat', 'islet', 'boat'), side() * between(30, 100), { sea: true, flip: rand() < 0.5 }))
      const [c, d] = stretch(16, { on: 'coast' })
      poles(c, d)
    },
    tunnel() {
      const n = Math.round(between(60, 105))
      const [a, b] = stretch(20, { on: 'cape', to: Math.max(5, y - 2) })
      poles(a, b)
      put(segs[a + 4], 'tunnelSign', 8.6, { solid: 0.4 })
      const [from, to] = stretch(n, { curve: side() * between(0.0014, 0.0032), to: Math.max(5, y - 3), tunnel: true })
      segs[from].portal = true
      every(from, to, 1, (s) => { s.lit = s.i % 6 === 0 })
      const [c, d] = stretch(14, { on: 'cape' })
      poles(c, d)
    },
  }

  const nextLeg = () => {
    const n = gates.length - 1
    const legs = LEGS[n]
    const from = segs.length
    if (legs) legs.forEach((p) => pieces[p]())
    else {
      let last = null
      const names = Object.keys(pieces)
      for (let k = 0; k < 6; k++) {
        const free = names.filter((p) => p !== last)
        pieces[last = free[Math.floor(rand() * free.length)]]()
      }
    }
    // More of them the further you come, but never so close that two make a wall.
    const gap = Math.max(34, 78 - n * 9)
    for (let i = from + (n ? 20 : 60); i < segs.length; i += Math.round(gap * between(0.8, 1.3))) {
      const oncoming = rand() < Math.min(0.45, 0.2 + n * 0.06)
      const kind = oncoming ? some('wagon', 'lorry', 'camper', 'wagon') : some('tractor', 'camper', 'camper', 'wagon', 'lorry')
      traffic.push({ at: i * STEP, kind, way: oncoming ? -1 : 1, speed: SPEEDS[kind] * between(0.9, 1.1) })
    }
    gate((segs.length - from) * STEP)
  }
  const gate = (length) => {
    const n = gates.length
    // Metres a second it takes to be in time. The car does 58, and the clock gets stricter
    // for twenty legs, so every drive ends somewhere.
    const pace = 47 + Math.min(20, n) * 0.3
    const g = { i: segs.length, at: segs.length * STEP, name: PLACES[n % PLACES.length], length }
    // The seconds for getting to a gate are given at the one before.
    if (n) gates[n - 1].seconds = Math.round(length / pace)
    gates.push(g)
    const [a, b] = stretch(8, { on: 'coast' })
    poles(a, b)
    segs[g.i].gate = n
  }
  // Somewhere to stand before the start.
  const [a, b] = stretch(20)
  poles(a, b)
  trees(a, b, 3, [1], ['birch', 'spruce', 'bush'])
  put(segs[14], 'rorbu', -18)
  gate(0)

  /** Makes sure the road is there as far as segment i, and one leg more. */
  const reach = (i) => { while (segs.length <= i || gates.length < 3) nextLeg() }
  reach(400)
  return { segs, gates, moose, traffic, reach }
}

/** Metres a second, in their own good time. */
const SPEEDS = { tractor: 10, camper: 20, wagon: 23, lorry: 18 }

/** How high the ground is at x metres from the middle of the road. */
export function groundAt(seg, x) {
  const side = x < 0 ? seg.left : seg.right
  let [px, py] = [x < 0 ? -7 : 7, seg.y]
  if (Math.abs(x) <= 7) return seg.y
  for (const [qx, qy] of side) {
    if (Math.abs(x) <= Math.abs(qx)) return qx === px ? qy : py + (qy - py) * (x - px) / (qx - px)
    ;[px, py] = [qx, qy]
  }
  return py
}

/** The road's height and bend at a distance along it, between the segments. */
export function roadAt(route, z) {
  const i = Math.max(0, Math.floor(z / STEP))
  const t = Math.max(0, z / STEP - i)
  const [a, b] = [route.segs[i], route.segs[i + 1]]
  return { seg: a, y: a.y + (b.y - a.y) * t, curve: a.curve + (b.curve - a.curve) * t, slope: (b.y - a.y) / STEP }
}
