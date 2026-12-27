import { lit, newLight, newPad, pack, rgb } from './ink.js'
import { groundAt, RAIL, ROAD, roadAt, STEP } from './route.js'
import { nightAt } from './rules.js'
import { gateway, scenery } from './scenery.js'
import { newSky } from './sky.js'
import { ANGLES, BACK, BRAKE, LEANS, LENS, ROUND, vehicles } from './vehicles.js'
import { widthOf, write } from './font.js'

export const WIDE = 320
export const HIGH = 240
/** Segments shown, and how high the camera is over the road. */
const AHEAD = 91
const EYE = 3.9
/** Nothing nearer than this, in metres, or it would be infinitely large. */
const NEAR = 1

/** Autumn, two shades of each, taking turns along the road so that speed can be seen. */
const GROUND = Object.fromEntries(Object.entries({
  grass: ['#8c9644', '#7c883e'], hay: ['#d8b454', '#c8a44c'], heath: ['#a4643e', '#945838'], moss: ['#566a3c', '#4c5e36'], moor: ['#7a6450', '#6e5a4a'],
  rock: ['#8a7e94', '#7a6e86'], cliff: ['#6e627e', '#60546e'], shore: ['#c4b4bc', '#a898a8'], deck: ['#8c8498', '#7c7488'],
  road: ['#645c72', '#5c546a'], gravel: ['#a09098', '#8c7e88'], paint: ['#f4ece4', '#f4ece4'], yellow: ['#ffc83c', '#ffc83c'],
  steel: ['#dcd4dc', '#cfc6d2'], under: ['#8c8298', '#7e748c'], wall: ['#9c8c90', '#8c7c84'],
}).map(([k, v]) => [k, v.map(rgb)]))
const ARCH = [[-7.7, 0], [-7.7, 3.6], [-5.2, 6], [0, 7.1], [5.2, 6], [7.7, 3.6], [7.7, 0]]
const COLLAR = [[-8.9, 0], [-8.9, 4.2], [-6, 7.2], [0, 8.5], [6, 7.2], [8.9, 4.2], [8.9, 0]]
const SOOT = [26, 14, 24]

/** Smoke and dust: a round patch with holes in it. */
function puff(colour) {
  const p = newPad(16, 16)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x - 7.5) ** 2 + (y - 7.5) ** 2 < 56 && (x + y * 2) % 4 === 0) p.dot(x, y, colour)
  return p.sprite(1.2, 8, 12)
}

/** Paints every picture once and gives back the one function that draws a moment of the game. */
export function newView() {
  const own = vehicles()
  const art = { ...scenery(), smoke: puff('#e8e0ec'), dust: puff('#c8a878') }
  const gateways = new Map()
  const sky = newSky()
  const light = newLight()
  // What each edge between segments is on the screen: distance, centre, scale and height.
  const Z = new Float64Array(AHEAD + 1)
  const X = new Float64Array(AHEAD + 1)
  const K = new Float64Array(AHEAD + 1)
  const Y = new Float64Array(AHEAD + 1)
  const inside = new Float64Array(AHEAD + 1)

  return function view(ink, g, { calm = false, texts }) {
    const { route } = g
    const { segs } = route
    const night = nightAt(g)
    const hour = sky.at(night)
    const z0 = g.z + g.v * g.left - BACK
    const at = roadAt(route, z0 + BACK)
    const jolt = !calm && g.bump > 0 ? Math.round(Math.sin(g.t * 70) * g.bump * 8) : 0
    const high = at.y + EYE
    const horizon = Math.round(108 + (roadAt(route, z0 + BACK + 24).y - at.y) / 24 * LENS * 0.45) + jolt
    const eyeX = g.x * 0.86
    const first = Math.max(0, Math.floor(z0 / STEP))

    if (!segs[first].tunnel || !segs[Math.min(segs.length - 1, first + 60)].tunnel) {
      sky.paint(ink, horizon, g.heading, g.t, night)
      sky.sea(ink, horizon, g.t, z0, high)
    }

    let slope = 0
    let centre = 0
    for (let n = 0; n <= AHEAD; n++) {
      const seg = segs[first + n]
      const far = (first + n) * STEP - z0
      if (n) {
        const bend = segs[first + n - 1].curve
        const by = n === 1 ? far : STEP
        centre += slope * by + bend * by * by / 2
        slope += bend * by
      }
      Z[n] = n ? Math.max(NEAR, far) : NEAR
      X[n] = centre - eyeX
      K[n] = LENS / Z[n]
      Y[n] = seg.y
      inside[n] = seg.tunnel ? 1 : 0
    }
    // The first segment begins where the camera can see it, not where it began.
    const t0 = Math.min(1, Math.max(0, (z0 + NEAR) / STEP - first))
    const cut = (a, b) => a + (b - a) * t0
    Y[0] = cut(Y[0], Y[1])

    const sx = (n, x) => WIDE / 2 + (X[n] + x) * K[n]
    const sy = (n, h) => horizon + (high - h) * K[n]
    /** From one point across the road to another, along a segment. */
    const strip = (n, xa, ya, xb, yb, xa2, ya2, xb2, yb2, c) => ink.quad(
      sx(n, xa), sy(n, ya), sx(n, xb), sy(n, yb), sx(n + 1, xb2), sy(n + 1, yb2), sx(n + 1, xa2), sy(n + 1, ya2), c,
    )
    const flat = (n, xa, xb, c, wide = 0) => strip(n, xa - wide / K[n], Y[n], xb + wide / K[n], Y[n], xa - wide / K[n + 1], Y[n + 1], xb + wide / K[n + 1], Y[n + 1], c)

    const beam = Math.max(hour.lamps * 0.85, inside[Math.min(2, AHEAD)] * 0.5)
    const [hr, hg, hb] = hour.haze
    /** Sets the light for a segment: the hour's, or a tunnel's, and your own lamps on top. */
    const shine = (seg, z, x = 0) => {
      if (seg.tunnel) {
        const near = 1 - Math.min(seg.i % 6, 6 - seg.i % 6) / 3
        const b = 0.15 + 0.66 * near * near
        light.r = b * 1.12; light.g = b * 0.7; light.b = b * 0.5
        light.fog = Math.min(0.8, z / 420); light.hr = SOOT[0]; light.hg = SOOT[1]; light.hb = SOOT[2]
      } else {
        const [r, gr, b] = hour.light
        light.r = r; light.g = gr; light.b = b
        light.fog = Math.min(0.92, (z / 400) ** 1.5); light.hr = hr; light.hg = hg; light.hb = hb
        if (hour.lamps > 0.3 && seg.glow) {
          const p = seg.glow * hour.lamps * Math.max(0, 1 - Math.max(0, Math.abs(x) - 6) / 12)
          light.r += p; light.g += p * 0.78; light.b += p * 0.4
        }
      }
      const h = beam * 1.2 * Math.max(0, 1 - z / 95) ** 1.5 * Math.max(0, 1 - Math.max(0, Math.abs(x - g.x) - 2 - z * 0.12) / 9)
      light.r += h * 0.72; light.g += h * 0.64; light.b += h * 0.44
      return light
    }
    const colour = (name, seg, k = 1) => {
      const c = GROUND[name][Math.floor(seg.i / 3) & 1]
      const { r, g: gr, b } = light
      light.r *= k; light.g *= k; light.b *= k
      const out = lit(c, light)
      light.r = r; light.g = gr; light.b = b
      return out
    }

    /** Where a thing at x, h and z metres from the camera is on the screen. */
    const spot = (z, x, h) => {
      const n = Math.max(0, Math.min(AHEAD - 1, Math.floor((z + z0) / STEP) - first))
      const t = Math.min(1, Math.max(0, (z - Z[n]) / (Z[n + 1] - Z[n])))
      const k = LENS / z
      return { x: WIDE / 2 + (X[n] + (X[n + 1] - X[n]) * t + x) * k, y: horizon + (high - (Y[n] + (Y[n + 1] - Y[n]) * t) - h) * k, k, seg: segs[first + n] }
    }

    const bubbles = []
    /** What moves, furthest away first. Drawn a little late, so that the road in front of it does not cover its wheels. */
    const items = [
      ...g.cars.map((c) => ({ z: c.z - z0 + c.v * c.way * g.left, draw: (z) => {
        const p = spot(z, c.x, 0)
        shine(p.seg, z, c.x)
        const side = Math.atan2((p.x - WIDE / 2) / p.k, z)
        const k = ANGLES.reduce((best, a, i) => (Math.abs(a + side) < Math.abs(ANGLES[best] + side) ? i : best), 0)
        const s = own[c.kind][c.way > 0 ? 'behind' : 'front'][k]
        ink.shadow(p.x, p.y, 1.45 * p.k, Math.max(1, 0.42 * p.k))
        ink.blit(s, p.x, p.y, p.k * s.scale, light)
        if (g.t - c.honk < 1.3) bubbles.push([texts.honk, p.x, p.y - 3.4 * p.k])
      } })),
      ...g.moose.map((m) => ({ z: m.z - z0, draw: (z) => {
        const cross = g.t - m.cross < 1.6
        const h = Math.abs(m.x) > 7 ? groundAt(segs[Math.floor(m.z / STEP)], m.x) - segs[Math.floor(m.z / STEP)].y : 0
        const p = spot(z, m.x, h)
        shine(p.seg, z, m.x)
        const s = cross ? art.crossMoose : art.moose[Math.floor(m.walked / 0.42) % 4]
        ink.shadow(p.x, p.y, 1.5 * p.k, Math.max(1, 0.3 * p.k))
        ink.blit(s, p.x, p.y, p.k * s.scale, light, m.way > 0)
        if (cross) bubbles.push([texts.moose, p.x - m.way * 0.8 * p.k, p.y - 3.9 * p.k])
      } })),
      { z: BACK, draw: () => {
        const p = spot(BACK, g.x, 0)
        shine(at.seg, BACK, g.x)
        // Your own car is always seen well enough to be steered.
        light.r = Math.max(0.62, light.r); light.g = Math.max(0.58, light.g); light.b = Math.max(0.66, light.b)
        const [px, py] = [Math.round(p.x), Math.round(p.y) + (!calm && g.grass && g.v > 6 ? Math.floor(g.t * 18) % 2 : 0)]
        ink.shadow(px, py + 8, 34, 15)
        let s
        if (g.spinning > 0) s = own.round[Math.floor(((g.spin * g.spinning / 1.1 % 1) + 1) % 1 * ROUND) % ROUND]
        else {
          // Into the bend, with a little of the angle it is seen at, and tail out when it slides.
          const lean = g.steer * (0.13 + 0.1 * g.skid) - Math.atan2((p.x - WIDE / 2) / p.k, BACK) * 0.5 + g.vx * 0.006
          const k = LEANS.reduce((best, a, i) => (Math.abs(a - lean) < Math.abs(LEANS[best] - lean) ? i : best), 0)
          s = own.leans[k]
        }
        const lamps = s.index(BRAKE)
        const swap = []
        swap[lamps] = g.braking ? [255, 70, 60] : hour.lamps > 0.5 || at.seg.tunnel ? [226, 30, 48] : [168, 22, 44]
        ink.blit(s, px, py, 1, light, false, swap)
        const cloud = g.grass && g.v > 8 ? art.dust : g.skid > 0.4 && g.v > 12 ? art.smoke : null
        if (cloud) {
          for (let i = 0; i < 6; i++) {
            const age = (g.t * 2.6 + i / 6) % 1
            ink.blit(cloud, px + (i % 2 ? 30 : -30) + (i - 2.5) * 3 * age - g.vx * age * 3, py + 24 - age * 9, 0.5 + age * 1.1, light)
          }
        }
      } },
    ].filter((o) => o.z > 2.5 && o.z < AHEAD * STEP - 12).sort((a, b) => b.z - a.z)

    const thing = (o, z, n) => {
      const s = art[o.name]
      const seg = segs[first + n]
      const k = LENS / z
      const x = WIDE / 2 + (X[n] + o.x) * K[n] * (z === Z[n] ? 1 : k / K[n])
      const h = o.sea ? 0.12 * Math.sin(g.t * 1.3 + o.x) * (o.name === 'boat' ? 1 : 0) : (o.ground ??= groundAt(seg, o.x))
      shine(seg, z, o.x)
      ink.blit(s, x, horizon + (high - h) * k, k * s.scale * (o.size ?? 1), light, o.flip)
    }

    const rail = (n, seg, x) => {
      const [a, b] = [Y[n], Y[n + 1]]
      if (Z[n] < 130 && seg.i % 2 === 0) ink.quad(sx(n, x - 0.1), sy(n, a), sx(n, x + 0.1), sy(n, a), sx(n, x + 0.1), sy(n, a + 0.6), sx(n, x - 0.1), sy(n, a + 0.6), colour('under', seg, 0.7))
      strip(n, x, a + 0.4, x, a + 0.62, x, b + 0.4, x, b + 0.62, colour('under', seg))
      strip(n, x, a + 0.6, x, a + 0.88, x, b + 0.6, x, b + 0.88, colour('steel', seg))
      if (Z[n] > 60) ink.line(sx(n, x), sy(n, a + 0.8), sx(n + 1, x), sy(n + 1, b + 0.8), colour('steel', seg))
      if (seg.i % 8 === 0 && Z[n] < 200) ink.rect(sx(n, x), sy(n, a + 0.8), Math.max(1, 0.12 * K[n]), Math.max(1, 0.16 * K[n]), 0xff40b0ff)
    }

    const beside = (n, seg, next, side) => {
      const [now, then] = [seg[side], next[side]]
      const mats = seg[`${side}Of`]
      const s = side === 'left' ? -1 : 1
      const here = (j, k) => (n ? now[j][k] : cut(now[j][k], then[j][k]))
      for (let j = 3; j >= 0; j--) {
        const inX = j ? here(j - 1, 0) : s * 7
        const inY = j ? here(j - 1, 1) : Y[n]
        const inX2 = j ? then[j - 1][0] : s * 7
        const inY2 = j ? then[j - 1][1] : Y[n + 1]
        const grain = 0.9 + 0.2 * ((seg.grain * (j + 1) * 7) % 1)
        // Rock faces turn from the light, to the right of it.
        const turn = mats[j] === 'cliff' || mats[j] === 'rock' ? 0.92 + 0.16 * ((seg.grain * (j + 2) * 13) % 1) : 1
        shine(seg, Z[n], here(j, 0))
        strip(n, inX, inY, here(j, 0), here(j, 1), inX2, inY2, then[j][0], then[j][1], colour(mats[j], seg, grain * turn))
      }
    }

    const hole = (n, seg, next) => {
      const lampHere = seg.lit
      for (let j = 0; j < 6; j++) {
        const [a, b] = [ARCH[j], ARCH[j + 1]]
        const k = [0.72, 0.86, 1, 0.94, 0.78, 0.62][j] * (0.86 + 0.28 * ((seg.grain * (j + 3) * 11) % 1))
        strip(n, a[0], Y[n] + a[1], b[0], Y[n] + b[1], a[0], Y[n + 1] + a[1], b[0], Y[n + 1] + b[1], colour('wall', seg, k))
      }
      if (lampHere) strip(n, -0.7, Y[n] + 6.7, 0.7, Y[n] + 6.7, -0.7, Y[n + 1] * 0.5 + Y[n] * 0.5 + 6.7, 0.7, Y[n + 1] * 0.5 + Y[n] * 0.5 + 6.7, 0xffa8e8ff)
      for (const x of [-7.6, 7.6]) {
        strip(n, x, Y[n], x, Y[n] + 0.7, x, Y[n + 1], x, Y[n + 1] + 0.7, colour('steel', seg, 0.6))
        if (seg.i % 3 === 0) ink.rect(sx(n, x), sy(n, Y[n] + 0.9), Math.max(1, 0.14 * K[n]), Math.max(1, 0.2 * K[n]), x < 0 ? 0xffe8f0ff : 0xff3040ff)
      }
      // The way out on foot, every hundred metres or so.
      if (seg.i % 25 === 3 && next.tunnel) {
        const k = (K[n] * 2 + K[n + 1]) / 3
        const x = (sx(n, 7.5) * 2 + sx(n + 1, 7.5)) / 3
        if (n > 1) ink.quad(sx(n, 7.5), sy(n, Y[n] + 2.4), sx(n, 7.5), sy(n, Y[n] + 3.3), x, horizon + (high - Y[n] - 3.3) * k, x, horizon + (high - Y[n] - 2.4) * k, pack(40, 210, 120))
      }
    }

    /** The mountainside a tunnel goes into, down to the water, and a lining of concrete round the arch. */
    const front = (n, seg) => {
      const y = Y[n]
      shine({ i: seg.i, glow: 0 }, Z[n])
      ink.blit(art.crag, sx(n, 0), sy(n, y), K[n] * art.crag.scale, light, false, null, sy(n, 0))
      const p = ([x, h]) => [sx(n, x), sy(n, y + h)]
      for (let j = 0; j < 6; j++) ink.quad(...p(ARCH[j]), ...p(COLLAR[j]), ...p(COLLAR[j + 1]), ...p(ARCH[j + 1]), colour('steel', seg, [0.9, 1, 1.08, 1, 0.86, 0.74][j]))
    }

    /** Where the land begins again after a bridge, its end is a cliff down to the water. */
    const bank = (n, seg) => {
      shine(seg, Z[n])
      let [px, py] = [7, Y[n]]
      seg.right.forEach(([x, h], j) => {
        ink.quad(sx(n, px), sy(n, py), sx(n, x), sy(n, h), sx(n, x), sy(n, 0), sx(n, px), sy(n, 0), colour('cliff', seg, 0.72 + 0.1 * j + 0.2 * seg.grain))
        ;[px, py] = [x, h]
      })
    }

    const tower = (n, seg) => {
      const y = Y[n]
      const [foot, top] = [y - 3, y + 36]
      shine(seg, Z[n] * 0.8)
      const cable = colour('steel', seg, 0.9)
      for (let d = -26; d <= 26; d += 4) {
        const m = n + d
        if (d === 0 || m < 1 || m > AHEAD) continue
        for (const s of [-1, 1]) ink.line(sx(n, s * 2.4), sy(n, top - Math.abs(d) * 0.35), sx(m, s * 7.5), sy(m, Y[m] + 0.6), cable)
      }
      for (const s of [-1, 1]) {
        const c = colour('steel', seg, s < 0 ? 0.95 : 0.7)
        ink.quad(sx(n, s * 8.1), sy(n, foot), sx(n, s * 9.5), sy(n, foot), sx(n, s * 2.9), sy(n, top), sx(n, s * 1.7), sy(n, top), c)
      }
      ink.quad(sx(n, -7.2), sy(n, y + 9.6), sx(n, 7.2), sy(n, y + 9.6), sx(n, 6.9), sy(n, y + 11), sx(n, -6.9), sy(n, y + 11), colour('steel', seg, 0.85))
      ink.quad(sx(n, -3), sy(n, top - 1.5), sx(n, 3), sy(n, top - 1.5), sx(n, 2.6), sy(n, top + 0.6), sx(n, -2.6), sy(n, top + 0.6), colour('steel', seg, 0.95))
      const r = Math.max(1, 0.5 * K[n])
      ink.rect(sx(n, 0) - r / 2, sy(n, top + 1), r, r, 0xff3c40ff)
    }

    let i = 0
    for (let n = AHEAD - 1; n >= 0; n--) {
      const seg = segs[first + n]
      const next = segs[first + n + 1]
      if (seg.bank && n) bank(n, seg)
      if (!seg.tunnel) { beside(n, seg, next, 'left'); beside(n, seg, next, 'right') }
      shine(seg, Z[n])
      if (seg.tunnel) flat(n, -7.7, 7.7, colour('gravel', seg))
      else if (!seg.bridge) { flat(n, -7, -ROAD, colour('gravel', seg)); flat(n, ROAD, 7, colour('gravel', seg)) } else flat(n, -7.7, 7.7, colour('deck', seg))
      flat(n, -ROAD, ROAD, colour('road', seg))
      if (Z[n] < 260) {
        flat(n, -ROAD + 0.2, -ROAD + 0.36, colour('paint', seg, 0.9), 0.15)
        flat(n, ROAD - 0.36, ROAD - 0.2, colour('paint', seg, 0.9), 0.15)
        if (seg.i % 4 < 2) flat(n, -0.09, 0.09, colour('yellow', seg), 0.2)
      }
      if (seg.tunnel) hole(n, seg, next)
      if (seg.portal && n) front(n, seg)
      for (const o of seg.things) if (n && o.x < -RAIL) thing(o, Z[n], n)
      shine(seg, Z[n])
      if (seg.rail && !seg.tunnel) rail(n, seg, -RAIL)
      if (seg.railRight) rail(n, seg, RAIL)
      for (const o of seg.things) if (n && o.x >= -RAIL) thing(o, Z[n], n)
      if (seg.tower && n) tower(n, seg)
      if (seg.gate !== undefined && n) {
        const { name } = route.gates[seg.gate]
        if (!gateways.has(name)) gateways.set(name, gateway(name))
        shine(seg, Z[n])
        ink.blit(gateways.get(name), sx(n, 0), sy(n, Y[n]), K[n] * gateways.get(name).scale, light)
      }
      while (i < items.length && items[i].z - 3.4 > Z[n]) items[i].draw(items[i++].z)
    }
    while (i < items.length) items[i].draw(items[i++].z)

    for (const [str, x, y] of bubbles) {
      const half = widthOf(str) / 2 + 5
      const bx = Math.min(WIDE - half - 2, Math.max(half + 2, x))
      const by = Math.max(40, y)
      ink.rect(bx - half, by - 14, half * 2, 13, 0xff1a0a1e)
      ink.rect(bx - half + 1, by - 13, half * 2 - 2, 11, 0xffe8f4fc)
      ink.rect(bx - 2, by - 2, 4, 3, 0xffe8f4fc)
      write(ink, str, bx, by - 11, 0xff1a0a1e, { align: 0.5, shade: 0 })
    }
  }
}
