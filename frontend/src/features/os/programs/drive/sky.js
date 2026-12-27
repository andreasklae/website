import { BAYER, mix, pack, rgb } from './ink.js'
import { seeded } from './route.js'

/** How much sky there is above the horizon, at most, and how far round the mountains go before they repeat. */
const HIGH = 150
const W = 320
const ROUND = 1024
const STEPS = 30
/** How a curtain of northern light fades upwards, worked out beforehand: it is asked for ten thousand times a frame. */
const FADE = Array.from({ length: 65 }, (_, i) => (1 - i / 64) ** 1.4)

/**
 * The evening, from the sun on the fjord to the middle of the night. `sky` is from the zenith to the horizon,
 * `light` what falls on things, `haze` what distance turns into, and the rest are for the mountains and the sea.
 */
const HOURS = [
  { at: 0, sky: ['#2c2468', '#6a3088', '#c84480', '#ff7a5c', '#ffc468'], light: [1.04, 0.9, 0.86], haze: '#e07a78', far: ['#8c4a88', '#5c3478', '#ffb48c', '#a0649c'], near: ['#6c3870', '#3c2458', '#e08878', '#7c4c80'], sea: '#5c3a78', glint: '#ffd890', cloud: ['#ffb070', '#e06080', '#8c3c80'], sun: 1, stars: 0, aurora: 0, lamps: 0.1 },
  { at: 0.3, sky: ['#1a1850', '#45267a', '#93367e', '#e2586c', '#ffa468'], light: [0.84, 0.7, 0.78], haze: '#a8587c', far: ['#643a7c', '#40286a', '#e08c88', '#745090'], near: ['#4a2a62', '#28194a', '#a8607c', '#58386c'], sea: '#3c2a68', glint: '#ffb080', cloud: ['#ff8c6c', '#b84478', '#5c2c70'], sun: 1, stars: 0.2, aurora: 0, lamps: 0.6 },
  { at: 0.55, sky: ['#0c1038', '#1c2058', '#3c3278', '#7c4a88', '#c87c8c'], light: [0.5, 0.5, 0.76], haze: '#54487c', far: ['#3a3668', '#262550', '#7c70a0', '#504c80'], near: ['#282850', '#171838', '#58507c', '#38365c'], sea: '#22265a', glint: '#c898b0', cloud: ['#94587c', '#5c3c70', '#30285c'], sun: 0, stars: 0.6, aurora: 0.3, lamps: 1 },
  { at: 0.8, sky: ['#050a26', '#0a153c', '#122858', '#204470', '#34607c'], light: [0.34, 0.42, 0.68], haze: '#203c60', far: ['#24385c', '#162444', '#6484a4', '#3c5474'], near: ['#162644', '#0c1630', '#3c5474', '#263a58'], sea: '#102444', glint: '#6c94ac', cloud: ['#2c4c6c', '#1c3454', '#122444'], sun: 0, stars: 1, aurora: 0.8, lamps: 1 },
  { at: 1, sky: ['#03061c', '#061030', '#0a1e48', '#12365c', '#1c5068'], light: [0.29, 0.39, 0.62], haze: '#143450', far: ['#1c3450', '#101e3a', '#5c84a0', '#34506c'], near: ['#102038', '#081024', '#34506c', '#1e344c'], sea: '#0a1c38', glint: '#5c9ca4', cloud: ['#183850', '#102840', '#0a1c34'], sun: 0, stars: 1, aurora: 1, lamps: 1 },
].map((h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'string' ? rgb(v) : Array.isArray(v) && typeof v[0] === 'string' ? v.map(rgb) : v])))

const blend = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t : typeof a[0] === 'number' ? mix(a, b, t) : a.map((v, i) => mix(v, b[i], t)))

/** What the light is like, from 0 at sunset to 1 at night. */
export function hourAt(night) {
  const i = Math.max(1, HOURS.findIndex((h) => h.at >= night))
  const [a, b] = [HOURS[i - 1], HOURS[i]]
  const t = (night - a.at) / (b.at - a.at)
  return Object.fromEntries(Object.keys(a).map((k) => [k, blend(a[k], b[k], t)]))
}

/**
 * Mountains out of overlapping peaks, each with a lit side, a dark side and snow, as numbers into a small palette:
 * 1 lit rock, 2 dark rock, 3 lit snow, 4 snow in shadow, 5 a lamp in a window by the water.
 */
function ridge({ seed, h, peaks, tall, steep, snow, lamps = 0 }) {
  const rand = seeded(seed)
  const data = new Uint8Array(ROUND * h)
  const noise = Array.from({ length: ROUND }, () => rand())
  const list = Array.from({ length: peaks }, (_, i) => {
    const big = rand() ** 1.4
    return { x: (i + rand() * 0.9) * ROUND / peaks, top: h * (tall[0] + (tall[1] - tall[0]) * big), l: steep * (0.7 + rand() * 0.7), r: steep * (0.7 + rand() * 0.7) }
  }).sort((a, b) => b.top - a.top)
  for (const p of list) {
    // The crest wanders on its way down, and so does every edge.
    let crest = 0
    let [cutL, cutR] = [0, 0]
    for (let d = 0; d < p.top; d++) {
      const y = h - Math.round(p.top) + d
      if (y < 0) continue
      crest += (rand() - 0.42) * 1.6
      cutL += (1 / p.l) * (0.3 + rand() * 1.4)
      cutR += (1 / p.r) * (0.3 + rand() * 1.4)
      for (let x = Math.round(-cutL); x <= cutR; x++) {
        const u = ((Math.round(p.x) + x) % ROUND + ROUND) % ROUND
        // Gullies run down both flanks.
        const gully = Math.sin((x - crest) * 0.24 + noise[(u >> 3) & 1023] * 3 + d * 0.1) > 0.62
        const bright = x < crest !== (gully && Math.abs(x - crest) > 3)
        const white = d < p.top * snow * (0.7 + 0.6 * noise[(u * 3) & 1023]) && !(gully && d > 6)
        data[y * ROUND + u] = white ? (bright ? 3 : 4) : bright ? 1 : 2
      }
    }
  }
  for (let i = 0; i < lamps; i++) data[(h - 1 - Math.floor(rand() * 3)) * ROUND + Math.floor((rand() < 0.7 ? 250 + rand() * 130 : rand() * ROUND))] = 5
  return { h, data }
}

/** Long thin evening clouds: 1 lit from under, 2, and 3 the dark top. */
function clouds() {
  const rand = seeded(21)
  const h = 74
  const data = new Uint8Array(ROUND * h)
  for (let i = 0; i < 42; i++) {
    const [cx, cy] = [rand() * ROUND, 6 + rand() ** 0.8 * 62]
    const long = 26 + rand() * 80
    const thick = 1 + rand() * 3.4 * (1 - cy / 110)
    for (let x = -long; x <= long; x++) {
      const t = 1 - (x / long) ** 2
      const wave = Math.sin(x * 0.13 + i) * 0.7 + Math.sin(x * 0.31 + i * 2) * 0.5
      const [up, down] = [Math.round(t * thick * (1.2 + wave * 0.5)), Math.round(t * thick * 0.5)]
      for (let y = -up; y <= down; y++) {
        const u = (Math.round(cx + x) % ROUND + ROUND) % ROUND
        const v = Math.round(cy + y)
        if (v < 0 || v >= h || (t < 0.35 && BAYER[(v & 3) * 4 + (u & 3)] > t * 3)) continue
        data[v * ROUND + u] = y >= down - 0.5 ? 1 : y > -up * 0.4 ? 2 : 3
      }
    }
  }
  return { h, data }
}

export function newSky() {
  const dome = new Uint32Array(W * HIGH)
  const far = ridge({ seed: 8, h: 58, peaks: 30, tall: [0.28, 1], steep: 1.25, snow: 0.42 })
  const near = ridge({ seed: 31, h: 34, peaks: 17, tall: [0.16, 0.95], steep: 0.5, snow: 0.16, lamps: 60 })
  const cloud = clouds()
  const rand = seeded(77)
  const stars = Array.from({ length: 170 }, () => [Math.floor(rand() * 512), Math.floor(rand() ** 1.3 * 120), rand()])
  /** The sky as last hung, how far round and how late it was then, and which third of it is next. */
  const canopy = new Uint32Array(W * HIGH)
  let [hung, dark, third] = [null, 0, 0]
  let shown = -1
  let hour = null

  const paintDome = () => {
    const { sky } = hour
    const steps = Array.from({ length: STEPS + 1 }, (_, i) => {
      const t = Math.min(sky.length - 1.0001, i / STEPS * (sky.length - 1))
      return pack(...mix(sky[Math.floor(t)], sky[Math.floor(t) + 1], t % 1))
    })
    for (let y = 0; y < HIGH; y++) {
      // More of the colour near the horizon, as there is.
      const t = ((y + 30) / (HIGH + 30)) ** 1.25 * STEPS
      for (let x = 0; x < W; x++) dome[y * W + x] = steps[Math.min(STEPS, Math.floor(t + BAYER[(y & 3) * 4 + (x & 3)]))]
    }
  }

  const layer = ({ h, data }, px, foot, shift, colours) => {
    const s = ((Math.round(shift) % ROUND) + ROUND) % ROUND
    for (let y = Math.max(0, foot - h); y < foot; y++) {
      const row = (y - foot + h) * ROUND
      for (let x = 0; x < W; x++) {
        const c = data[row + ((x + s) & (ROUND - 1))]
        if (c && colours[c]) px[y * W + x] = colours[c]
      }
    }
  }

  /** Curtains of light, green at the hem and violet above, laid over the sky in a few brightnesses only. */
  const aurora = (px, horizon, shift, t, power, x0, x1) => {
    for (let k = 0; k < 3; k++) {
      for (let x = x0; x < x1; x += 2) {
        const u = x + shift + k * 190
        const hem = horizon - 30 - k * 20 + 13 * Math.sin(u * 0.017 + t * 0.13 + k * 2) + 6 * Math.sin(u * 0.047 - t * 0.21)
        const fold = 0.5 + 0.5 * Math.sin(u * 0.13 + 3 * Math.sin(u * 0.021 + t * 0.2) + t * 0.5)
        const body = Math.max(0, 0.3 + 0.8 * Math.sin(u * 0.0115 - t * 0.07 + k * 1.7))
        const strong = power * body * (0.4 + 0.6 * fold) * (1 - k * 0.2)
        if (strong < 0.05) continue
        const tall = 46 + 30 * fold + 16 * Math.sin(u * 0.031 + t * 0.17)
        const from = Math.max(0, Math.ceil(hem - tall))
        const to = Math.min(horizon, Math.floor(hem) + 3)
        for (let y = from; y < to; y++) {
          const up = (hem - y) / tall
          const a = strong * (up < 0 ? 0.35 : FADE[(up * 64) | 0])
          if (a < 0.01) continue
          const v = Math.max(0, up)
          for (let u2 = x; u2 < x + 2; u2++) {
            const q = Math.floor(a * 7 + 0.1 + 0.8 * BAYER[(y & 3) * 4 + (u2 & 3)]) / 7
            if (!q) continue
            const p = px[y * W + u2]
            const r = (p & 255) + q * (16 + 210 * v * v)
            const gr = ((p >> 8) & 255) + q * (215 - 170 * v)
            const b = ((p >> 16) & 255) + q * (105 + 110 * v)
            px[y * W + u2] = 0xff000000 | (Math.min(255, b) << 16) | (Math.min(255, gr) << 8) | Math.min(255, r)
          }
        }
      }
    }
  }

  /** The sky itself, with its stars and northern lights, from one column to another. */
  const hang = (x0, x1, swing, t) => {
    for (let y = 0; y < HIGH; y++) {
      const row = y * W
      for (let i = row + x0; i < row + x1; i++) canopy[i] = dome[i]
    }
    if (hour.stars > 0) {
      for (const [x, y, k] of stars) {
        const u = ((Math.round(x - swing * 0.6) % 512) + 512) % 512
        if (u < x0 || u >= x1 || k > hour.stars) continue
        canopy[(HIGH - 140 + y) * W + u] = k < 0.12 ? 0xffffffff : k < 0.4 ? pack(190, 200, 235) : pack(112, 122, 170)
      }
    }
    if (hour.aurora > 0) aurora(canopy, HIGH, swing, t, hour.aurora, x0, x1)
  }

  /** The sun, cut by bars of sky, wider the further down. */
  const sun = (ink, x, y, r) => {
    for (let v = -r; v <= r; v++) {
      const at = (v + r) / (2 * r)
      if (at > 0.45 && (v + r) % 6 < (at - 0.3) * 5) continue
      const half = Math.sqrt(r * r - v * v)
      const c = mix([255, 240, 150], [255, 84, 110], Math.round(at * 9) / 9)
      ink.rect(x - half, y + v, Math.round(half * 2), 1, pack(...c))
    }
  }

  return {
    /** The light at this hour, kept until it has changed enough to see. */
    at(night) {
      const n = Math.round(night * 160)
      if (n !== shown) { shown = n; hour = hourAt(n / 160); paintDome() }
      return hour
    },
    /** Everything above the horizon. `turn` is how far round we have turned, in radians. */
    paint(ink, horizon, turn, t, night) {
      const { px } = ink
      const swing = turn * 90
      // The curtains are slow and dear, so a frame renews a third of them and keeps the rest.
      const all = hung === null || Math.abs(swing - hung) > 12 || Math.abs(night - dark) > 0.05
      for (let k = 0; k < 3; k++) if (all || k === third) hang(k * 108, Math.min(W, (k + 1) * 108), swing, t)
      third = (third + 1) % 3
      hung = swing
      dark = night
      px.set(canopy.subarray((HIGH - horizon) * W, HIGH * W))
      // It stays over the fjord however the road turns, only leaning a little our way.
      if (hour.sun > 0) sun(ink, Math.round(112 - Math.tanh(turn * 0.8) * 46), Math.round(horizon - 38 + night * 104), 32)
      const three = (cs) => [0, ...cs.map((c) => pack(...c))]
      const [under, middle, back] = hour.cloud.map((c) => pack(...c))
      // At night only their edges, so as not to stand in the way.
      layer(cloud, px, horizon - 18, swing * 0.7 + t * 0.8, hour.stars > 0.9 ? [0, middle, back, 0] : [0, under, middle, back])
      layer(far, px, horizon + 1, swing, three(hour.far))
      layer(near, px, horizon + 1, swing * 1.35 + 300, [...three(hour.near), hour.lamps > 0.5 ? pack(255, 214, 130) : 0])
      // A thin line of mist, or there is no telling where the mountains end and their reflection begins.
      if (horizon >= 0) ink.rect(0, horizon, W, 1, pack(...mix(hour.near[0], hour.haze, 0.55)))
    },
    /** The fjord: the sky again, upside down and shaken, with more of its own colour the nearer it is. */
    sea(ink, horizon, t, z, high) {
      const { px, h } = ink
      const [sr, sg, sb] = hour.sea
      const glint = pack(...hour.glint)
      const from = Math.max(0, horizon + 1)
      for (let y = from; y < h; y++) {
        const d = y - horizon + 0.5
        // How far out this row is, so that the swell comes towards us as we drive.
        const out = high * 190 / d
        const swell = Math.sin((out + z) * 0.35 + t * 0.9) + Math.sin((out + z) * 0.13 - t * 0.5)
        const row = Math.max(0, Math.floor(horizon - 4 - d * 0.78)) * W
        const shake = Math.round(Math.sin(d * 1.1 + t * 2.4) * (0.6 + d * 0.05) + swell * 0.6)
        const own = Math.min(0.86, 0.3 + d * 0.007 + (swell > 0.7 ? 0.1 : 0))
        // Red and blue together and green by itself: two sums a pixel and not three.
        const keep = Math.round((1 - own) * 256)
        const rb = (Math.round(sb * own) << 16) | Math.round(sr * own)
        const gr = Math.round(sg * own) << 8
        const to = y * W
        for (let x = 0; x < W; x++) {
          const u = x + shake
          const p = px[row + (u < 0 ? 0 : u >= W ? W - 1 : u)]
          px[to + x] = 0xff000000 | (((((p & 0xff00ff) * keep) >>> 8) & 0xff00ff) + rb) | (((((p & 0xff00) * keep) >>> 8) & 0xff00) + gr)
        }
        // Short bright strokes where a wave catches the light.
        if (d > 3) {
          const n = Math.floor((out + z) / Math.max(1.2, out * 0.03))
          const long = 2 + d * 0.09
          for (let k = 0; k < 4; k++) {
            const hash = Math.abs(Math.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1
            if (hash < 0.45) ink.rect(hash * 700 + Math.sin(t + n) * 3, y, Math.round(long * (0.6 + hash)), 1, glint)
          }
        }
      }
    },
  }
}
