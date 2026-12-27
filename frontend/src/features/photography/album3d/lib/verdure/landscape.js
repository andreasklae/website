import { hatch, lerp, mix, poly, WIDTH } from './brush.js'

export const SKY = '#ecd4ad'
export const EARTH = ['#3d2a1d', '#5a3c28', '#7b5535', '#976d45', '#b48a5a', '#cfac79', '#e2c795']

/** A line across the wall that meets itself again at the edge of the repeat. */
export const horizon = (y, waves) => (x) =>
  y + waves.reduce((s, [n, amp, phase]) => s + amp * Math.sin((x / WIDTH) * Math.PI * 2 * n + phase), 0)

/** Linen, faded unevenly, with the long horizontal streaks of old wool. */
export function sky(cartoon) {
  cartoon.add(0, WIDTH, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 760)
    g.addColorStop(0, '#e6cda5')
    g.addColorStop(0.35, '#efd8b3')
    g.addColorStop(0.75, '#f0d5ab')
    g.addColorStop(1, '#e3c08f')
    ctx.fillStyle = g
    ctx.fillRect(-1, 0, WIDTH + 2, 1000)
  })
  for (let k = 0; k < 46; k++) {
    const x = (k * 0.618 % 1) * WIDTH, y = (k * 0.383 % 1) * 700
    cartoon.add(x - 190, x + 190, (ctx, rng) => {
      for (const colour of ['#d9bb8c', '#f8e6c8', '#cfae7d']) {
        ctx.globalAlpha = 0.16
        hatch(ctx, rng, 26, colour, () => [
          x + (rng() - 0.5) * 200, y + (rng() - 0.5) * 90, 0, 60 + rng() * 110, 0.8 + rng() * 1.6])
      }
      ctx.globalAlpha = 1
    })
  }
}

/**
 * Ground: everything under a line, turned in bands from light at its brow to
 * dark at its foot, each let into the next with hatching.
 */
export function ground(cartoon, x0, x1, top, bottom, ramp, { step = 90, hatchLength = 46 } = {}) {
  const fill = (ctx, from, to) => {
    const n = Math.max(2, Math.round((to - from) / 8))
    ctx.beginPath()
    ctx.moveTo(from, bottom)
    for (let s = 0; s <= n; s++) ctx.lineTo(lerp(from, to, s / n), top(lerp(from, to, s / n)))
    ctx.lineTo(to, bottom)
    ctx.closePath()
    ctx.fillStyle = ramp[1]
    ctx.fill()
  }
  cartoon.add(x0, x1, (ctx) => fill(ctx, x0 - 0.5, x1 + 0.5))
  for (let x = x0; x < x1; x += step) {
    const end = Math.min(x + step, x1)
    cartoon.add(x - hatchLength, end + hatchLength, (ctx, rng) => {
      const depth = bottom - top((x + end) / 2)
      for (const [k, from, to, n] of [[0, 0.55, 1, 22], [2, 0, 0.8, 60], [3, 0, 0.5, 44], [2, 0.1, 0.8, 26], [4, 0, 0.2, 20], [1, 0.3, 0.95, 26], [3, 0.1, 0.7, 14]]) {
        hatch(ctx, rng, n, ramp[k], () => {
          const px = lerp(x, end, rng())
          const length = hatchLength * (0.4 + rng())
          const py = top(px) + depth * lerp(from, to, rng() ** 1.3) + 1.5
          const slope = (top(px + 6) - top(px - 6)) / 12
          // Nothing pokes out over the brow.
          if (py < top(px + length / 2) + 1 || py < top(px - length / 2) + 1) return null
          return [px, py, slope * 0.7 + (rng() - 0.5) * 0.1, length, 2.4 + rng() * 5]
        })
      }
    })
  }
}

/** A boulder, cut in flat faces and lit from the left. */
export function rock(cartoon, x, y, w, h, ramp = ['#4a2c1e', '#6e3f28', '#8c5533', '#a87146', '#c4935f']) {
  cartoon.add(x - w * 0.6, x + w * 0.6, (ctx, rng) => {
    const j = (v) => v * (0.9 + rng() * 0.2)
    const p = {
      a: [x - w * 0.5, y], b: [x - j(w * 0.46), y - j(h * 0.55)], c: [x - j(w * 0.2), y - j(h * 0.96)],
      d: [x + j(w * 0.18), y - h], e: [x + j(w * 0.42), y - j(h * 0.62)], f: [x + w * 0.5, y],
      m: [x - j(w * 0.05), y - j(h * 0.62)], n: [x + j(w * 0.12), y],
    }
    poly(ctx, [p.a, p.b, p.c, p.d, p.e, p.f], ramp[1])
    poly(ctx, [p.a, p.b, p.c, p.m, p.n], ramp[2])
    poly(ctx, [p.b, p.c, p.d, p.m], ramp[3])
    poly(ctx, [p.m, p.d, p.e, p.f, p.n], ramp[1])
    const inside = (fill, n, cx, cy, sx, sy, a) => hatch(ctx, rng, n, fill, () => [
      cx + (rng() - 0.5) * sx, cy + (rng() - 0.5) * sy, a + (rng() - 0.5) * 0.2, h * (0.2 + rng() * 0.25), 1 + h * 0.02])
    inside(ramp[4], 7, x - w * 0.14, y - h * 0.76, w * 0.34, h * 0.12, 0.1)
    inside(ramp[3], 12, x - w * 0.24, y - h * 0.38, w * 0.26, h * 0.4, 1.25)
    inside(ramp[1], 9, x - w * 0.1, y - h * 0.26, w * 0.26, h * 0.3, 1.25)
    inside(ramp[0], 14, x + w * 0.25, y - h * 0.3, w * 0.24, h * 0.34, 1.35)
    inside(ramp[2], 7, x + w * 0.2, y - h * 0.5, w * 0.22, h * 0.3, 1.3)
  })
}

/** Still water between two lines, blue where it is deep, linen where it shines. */
export function water(cartoon, x0, x1, top, bottom, { deep = 0.5 } = {}) {
  const outline = (ctx, a, b) => {
    const n = Math.max(2, Math.round((b - a) / 8))
    ctx.beginPath()
    for (let s = 0; s <= n; s++) ctx.lineTo(lerp(a, b, s / n), top(lerp(a, b, s / n)))
    for (let s = n; s >= 0; s--) ctx.lineTo(lerp(a, b, s / n), bottom(lerp(a, b, s / n)))
    ctx.closePath()
  }
  cartoon.add(x0, x1, (ctx) => {
    outline(ctx, x0, x1)
    ctx.fillStyle = '#64838b'
    ctx.fill()
  })
  // The lines run on past their own stretch of water into the next, so there
  // is never a place where one stops and another starts.
  const step = 60, spill = 70
  for (let x = x0; x < x1; x += step) {
    const a = Math.max(x0, x - spill), b = Math.min(x1, x + step + spill)
    cartoon.add(a, b, (ctx, rng) => {
      outline(ctx, a, b)
      ctx.clip()
      const mid = (a + b) / 2, y0 = top(mid), y1 = bottom(mid)
      const lines = (fill, n, p, q, fat) => hatch(ctx, rng, n, fill, () => {
        const length = 24 + rng() * 60
        return [lerp(a, b, rng()), lerp(y0, y1, lerp(p, q, rng())), 0, length, fat * (0.6 + rng())]
      })
      lines('#a9b5a2', 22, 0, 0.35, 2.6)
      lines('#d6c8a2', 14, 0, 0.22, 2.2)
      lines('#365764', 44 * deep * 2, 0.25, 0.85, 3)
      lines('#24404e', 30 * deep * 2, 0.4, 1, 2.6)
      lines('#819a98', 16, 0.35, 1, 1.6)
      lines('#d9cfae', 6, 0.3, 1, 1)
    })
  }
}

// --- buildings -------------------------------------------------------------

const STONE = { light: '#d9b988', face: '#b7925f', dark: '#8d6a45', deep: '#6b4d34', roof: '#a4603f', roofDark: '#7f4630', slate: '#8d8a6b' }

function block(ctx, rng, x, y, w, h, { roof = 'flat', windows = 0, side = 0.34, colours = STONE } = {}) {
  const c = colours, sx = x + w * (1 - side)
  ctx.fillStyle = c.face
  ctx.fillRect(x, y - h, w, h)
  ctx.fillStyle = c.dark
  ctx.fillRect(sx, y - h, w * side, h)
  // Courses of masonry, a few of them, never all.
  hatch(ctx, rng, Math.round(w * h / 90), c.light, () => [x + rng() * w * (0.92 - side), y - rng() * h, 0, 4 + rng() * 9, 0.7])
  hatch(ctx, rng, Math.round(w * h / 160), c.deep, () => [sx + rng() * w * side * 0.9, y - rng() * h, 0, 3 + rng() * 6, 0.7])
  for (let i = 0; i < windows; i++) {
    const wx = x + (w * (1 - side)) * ((i + 0.5) / windows), wh = Math.min(h * 0.24, 9)
    ctx.beginPath()
    ctx.fillStyle = c.deep
    ctx.arc(wx, y - h * 0.62, wh * 0.28, Math.PI, 0)
    ctx.rect(wx - wh * 0.28, y - h * 0.62, wh * 0.56, wh * 0.75)
    ctx.fill()
  }
  if (roof === 'gable') {
    poly(ctx, [[x - 2, y - h], [x + w * 0.22, y - h - w * 0.2], [x + w * 0.86, y - h - w * 0.2], [x + w + 2, y - h]], c.roof)
    hatch(ctx, rng, 9, c.roofDark, () => [x + w * (0.2 + rng() * 0.6), y - h - rng() * w * 0.17, 0, w * 0.2, 1])
  } else if (roof === 'peak') {
    poly(ctx, [[x - 2, y - h], [x + w / 2, y - h - w * 0.42], [x + w + 2, y - h]], c.face)
    poly(ctx, [[x + w / 2, y - h], [x + w / 2, y - h - w * 0.42], [x + w + 2, y - h]], c.dark)
  } else if (roof === 'spire') {
    poly(ctx, [[x - 2, y - h], [x + w * 0.5, y - h - w * 2.3], [x + w + 2, y - h]], c.slate)
    poly(ctx, [[x + w * 0.55, y - h], [x + w * 0.5, y - h - w * 2.3], [x + w + 2, y - h]], c.dark)
  } else if (roof === 'dome') {
    ctx.beginPath()
    ctx.ellipse(x + w / 2, y - h, w / 2 + 1, w * 0.4, 0, Math.PI, 0)
    ctx.fillStyle = c.face
    ctx.fill()
    ctx.strokeStyle = c.deep
    ctx.lineWidth = 0.9
    for (const k of [0.15, 0.55, 0.95]) {
      ctx.beginPath()
      ctx.ellipse(x + w / 2, y - h, (w / 2) * k, w * 0.4, 0, Math.PI, 0)
      ctx.stroke()
    }
  } else if (roof === 'ruin') {
    ctx.fillStyle = c.face
    for (let i = 0; i < 4; i++) ctx.fillRect(x + (w * i) / 4, y - h - rng() * 7, w * 0.2, 8)
  } else {
    ctx.fillStyle = c.light
    ctx.fillRect(x - 1.5, y - h - 2.5, w + 3, 3)
  }
}

/** The old town above the river, and its smoke. */
export function town(cartoon, x, y, s = 1, haze = 0) {
  const colours = Object.fromEntries(Object.entries(STONE).map(([k, v]) => [k, mix(v, SKY, haze)]))
  cartoon.add(x - 20 * s, x + 260 * s, (ctx, rng) => {
    ctx.translate(x, y)
    ctx.scale(s, s)
    const b = (...a) => block(ctx, rng, a[0], a[1], a[2], a[3], { colours, ...a[4] })
    ctx.globalAlpha = 0.16
    hatch(ctx, rng, 26, mix('#b99767', SKY, haze), (_, i) => [142 + Math.sin(i * 0.5) * 5 + i * 0.7, -112 - i * 3, -1.2 + Math.sin(i) * 0.5, 16, 5])
    ctx.globalAlpha = 1
    b(96, 0, 34, 88, { windows: 1, roof: 'flat' })
    b(104, -88, 17, 14, { roof: 'spire' })
    b(118, 0, 70, 74, { windows: 3, roof: 'gable' })
    b(38, 0, 42, 92, { windows: 1, roof: 'peak' })
    b(184, 0, 46, 58, { windows: 2, roof: 'ruin' })
    b(66, 0, 96, 50, { windows: 4, roof: 'gable' })
    b(0, 0, 44, 40, { roof: 'dome', windows: 3 })
    b(152, 0, 92, 30, { windows: 3, side: 0.2 })
    b(-14, 0, 90, 20, { windows: 0, side: 0.15 })
    // The arch in the wall, dark inside.
    ctx.beginPath()
    ctx.arc(196, -8, 11, Math.PI, 0)
    ctx.rect(185, -8, 22, 9)
    ctx.fillStyle = mix('#3b3a30', SKY, haze)
    ctx.fill()
  })
}

/** Broken arches, far off. */
export function ruins(cartoon, x, y, s = 1, haze = 0.35) {
  const c = (h) => mix(h, SKY, haze)
  cartoon.add(x, x + 130 * s, (ctx, rng) => {
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (const [px, py] of [[0, -24], [10, -30], [22, -26], [34, -36], [46, -34], [58, -44], [66, -40], [70, -50], [88, -50], [90, -36], [98, -30], [106, -14], [120, -8], [126, 0]]) ctx.lineTo(px, py)
    ctx.closePath()
    for (const [ax, r] of [[20, 8], [46, 10], [76, 7]]) {
      ctx.moveTo(ax + r, 0)
      ctx.lineTo(ax + r, -12)
      ctx.arc(ax, -12, r, 0, Math.PI, true)
      ctx.lineTo(ax - r, 0)
      ctx.closePath()
    }
    ctx.fillStyle = c('#a37f54')
    ctx.fill('evenodd')
    hatch(ctx, rng, 26, c('#c9a673'), () => [6 + rng() * 80, -20 - rng() * 16, 0, 9, 0.8])
    hatch(ctx, rng, 14, c('#77573a'), () => [60 + rng() * 40, -rng() * 34, 0, 8, 1])
  })
}

/** A long low bridge over the far river, and the hill town beyond it. */
export function bridge(cartoon, x, y, w, arches = 6, haze = 0.3) {
  const c = (h) => mix(h, SKY, haze)
  cartoon.add(x, x + w + 30, (ctx, rng) => {
    ctx.beginPath()
    ctx.rect(x, y - 17, w, 17)
    const r = (w / arches) * 0.34
    for (let i = 0; i < arches; i++) {
      const ax = x + (w * (i + 0.5)) / arches
      ctx.moveTo(ax + r, y)
      ctx.arc(ax, y - 5, r, 0, Math.PI, true)
      ctx.lineTo(ax - r, y)
      ctx.closePath()
    }
    ctx.fillStyle = c('#7f5d3c')
    ctx.fill('evenodd')
    ctx.fillStyle = c('#d8b988')
    ctx.fillRect(x, y - 18.5, w, 2)
    block(ctx, rng, x + w - 4, y, 17, 34, { roof: 'flat', windows: 1 })
  })
}

export function hillTown(cartoon, x, y, haze = 0.45) {
  const colours = Object.fromEntries(Object.entries(STONE).map(([k, v]) => [k, mix(v, SKY, haze)]))
  cartoon.add(x - 10, x + 260, (ctx, rng) => {
    for (const [dx, dy, w, h, roof] of [[96, -62, 44, 17, 'flat'], [150, -72, 38, 20, 'gable'], [196, -66, 40, 15, 'flat'],
      [60, -34, 40, 16, 'gable'], [112, -40, 34, 17, 'ruin'], [156, -42, 52, 18, 'flat'], [20, -8, 30, 15, 'peak'], [66, -10, 46, 14, 'flat'], [130, -14, 40, 18, 'dome'], [186, -16, 48, 16, 'gable']]) {
      block(ctx, rng, x + dx, y + dy, w, h, { roof, windows: Math.round(w / 11), colours })
    }
  })
}

// --- small growth ----------------------------------------------------------

/** Rushes and grass. */
export function tuft(cartoon, x, y, h, n, colours = ['#4a5238', '#7d7a4b', '#b7a566']) {
  cartoon.add(x - h, x + h, (ctx, rng) => {
    for (let i = 0; i < n; i++) {
      const lean = (rng() - 0.5) * h * 0.9, l = h * (0.55 + rng() * 0.5), bx = x + (rng() - 0.5) * h * 0.35
      ctx.beginPath()
      ctx.moveTo(bx - 0.9, y)
      ctx.quadraticCurveTo(bx + lean * 0.2, y - l * 0.7, bx + lean, y - l)
      ctx.quadraticCurveTo(bx + lean * 0.2 + 1.5, y - l * 0.65, bx + 0.9, y)
      ctx.fillStyle = colours[Math.floor(rng() * colours.length)]
      ctx.fill()
    }
  })
}

/** A five-petalled flower, seen a little from the side. */
export function flower(ctx, rng, x, y, r, colours = ['#c98672', '#e0ab93', '#f1d3bb']) {
  const turn = rng() * 6
  for (let i = 0; i < 6; i++) {
    const a = turn + (i / 6) * Math.PI * 2
    const px = x + Math.cos(a) * r * 0.55, py = y + Math.sin(a) * r * 0.42
    ctx.beginPath()
    ctx.ellipse(px, py, r * 0.52, r * 0.24, a, 0, 7)
    ctx.fillStyle = colours[i % 2]
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(px + Math.cos(a) * r * 0.12, py + Math.sin(a) * r * 0.1, r * 0.3, r * 0.1, a, 0, 7)
    ctx.fillStyle = colours[2]
    ctx.fill()
  }
  ctx.beginPath()
  ctx.arc(x, y, r * 0.16, 0, 7)
  ctx.fillStyle = '#8a5a2e'
  ctx.fill()
}
