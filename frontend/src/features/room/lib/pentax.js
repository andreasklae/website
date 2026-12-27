// A Pentax KX with its 50 mm lens, after three photographs of one.
//
// In millimetres, standing on y = 0 and facing +z, its middle at x = 0. The lens
// is a little to the right of that, as it is on the real one.

import {
  BoxGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, Euler, LatheGeometry, Matrix4, PlaneGeometry, Quaternion,
  RingGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { loft, ring } from './solids.js'

const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(1, 1, 1))

/** Turns what points up into what points out of the front. */
const OUT = Math.PI / 2
const LENS = { x: 6.6, y: 33 }

const SILVER = '#cbcac5'
const DARK_SILVER = '#8f8e8a'
const BLACK = '#1a1a1a'

/** Stacked outlines [y, w, depth, middle of the depth, corner], from the bottom up. */
const storeys = (levels, crease = 0.5) =>
  loft(levels.map(([y, w, d, z = 0, r = 2]) => ring(w, d, r, y, { y: -z })), [true, true], crease).rotateX(-Math.PI / 2)

/** A short cylinder whose side is cut into teeth, to grip. */
function knurl(r, h, teeth, deep = 0.5) {
  const g = new CylinderGeometry(r, r, h, teeth * 4).toNonIndexed()
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)]
    const l = Math.hypot(x, z)
    if (l < r * 0.9) continue
    const step = Math.round((Math.atan2(x, z) / (Math.PI * 2)) * teeth * 4 + teeth * 4) % 4
    const k = (r - (step < 2 ? 0 : deep)) / l
    p.setX(i, x * k); p.setZ(i, z * k)
  }
  g.computeVertexNormals()
  return g
}

/** Where each thing is printed on the sheet, in its pixels. */
export const SHEET = 1024
const CELLS = {
  face: [0, 0, 512, 512],
  glass: [512, 0, 768, 256],
  dial: [768, 0, 1024, 256],
  counter: [768, 256, 896, 384],
  mark: [896, 256, 1024, 384],
  kx: [512, 384, 768, 464],
  pentax: [0, 528, 512, 600],
  asahi: [512, 528, 768, 566],
  stops: [0, 640, 1024, 704],
}
const show = (g, [x0, y0, x1, y1]) => {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / SHEET, 1 - (y1 - uv.getY(i) * (y1 - y0)) / SHEET)
  }
  return g
}

/**
 * Lays leather round a body of rounded outline by how far round it is, so that
 * it neither stretches at the corners nor shows where it meets itself.
 */
function wrapped(made, w, d, r) {
  const g = made.index ? made.toNonIndexed() : made
  const [hw, hd, bend] = [w / 2 - r, d / 2 - r, (Math.PI / 2) * r]
  const whole = 4 * (hw + hd + bend)
  const round = (x, z) => {
    if (Math.abs(x) <= hw + 1e-6 && Math.abs(z) > hd) return z > 0 ? x : whole / 2 - x
    if (Math.abs(z) <= hd + 1e-6) return x > 0 ? hw + bend + hd - z : whole - hw - bend - hd + z
    const a = Math.atan2(Math.abs(x) - hw, Math.abs(z) - hd) * r
    if (x > 0) return z > 0 ? hw + a : whole / 2 - hw - a
    return z > 0 ? whole - hw - a : whole / 2 + hw + a
  }
  const [p, uv] = [g.attributes.position, g.attributes.uv]
  const turns = Math.round(whole / 38) / whole
  for (let i = 0; i < p.count; i += 3) {
    const s = [0, 1, 2].map((k) => round(p.getX(i + k), p.getZ(i + k)))
    const far = Math.max(...s)
    s.forEach((v, k) => uv.setXY(i + k, (far - v > whole / 2 ? v + whole : v) * turns, p.getY(i + k) / 38))
  }
  return g
}

/** A dark spot on the sheet, for glass with nothing printed on it. */
const plain = (g) => {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 640 / SHEET, 1 - 30 / SHEET)
  return g
}

/** `metal`, `black`, `leather`, `print` and `glass`, a mesh of each. */
export function pentax() {
  const made = { metal: new Assembly(), black: new Assembly(), leather: new Assembly(), print: new Assembly(), glass: new Assembly() }
  const put = (into, g, m, c) => { made[into].add(g, m, c); g.dispose() }
  const up = (r, h, n = 40) => new CylinderGeometry(r, r, h, n)

  // --- the body, from the foot up
  put('metal', storeys([[0, 137, 27, 0, 8], [1, 139, 29, 0, 9], [5, 139, 29, 0, 9]]), at(), SILVER)
  put('black', storeys([[5, 141, 30, 0, 9], [8, 141.6, 30.4, 0, 9]]), at(), BLACK)
  const wrap = storeys([[8, 141, 30, 0, 9], [53, 141, 30, 0, 9]])
  put('leather', wrapped(wrap, 141, 30, 9), at())
  put('black', storeys([[53, 141.6, 30.4, 0, 9], [57.4, 141.6, 30.4, 0, 9]]), at(), BLACK)
  put('metal', storeys([[57.4, 143, 31, 0, 9.5], [71.4, 143, 31, 0, 9.5], [73, 140.5, 28.5, 0, 8.5]], 0.4), at(), SILVER)

  // --- the front of the mirror box, and the prism over it
  const { x: lx, y: ly } = LENS
  put('metal', storeys([[9, 58, 16, 18], [36, 65, 16, 18], [57, 62, 16, 18], [64.5, 53, 17, 18.5]], 0.3), at(lx), SILVER)
  put('black', storeys([[64.4, 53.4, 42.6, 7], [65.4, 53.4, 42.6, 7]]), at(lx), BLACK)
  put('metal', storeys([
    [65.4, 53, 42, 7, 1.2], [72, 49, 42, 7, 1.2], [79.5, 36, 40, 6, 1.2], [90.5, 21, 23, -2.5, 1.2],
  ], 0.2), at(lx), SILVER)
  put('black', new BoxGeometry(8.5, 4.6, 2), at(lx, 62.3, 26.7), BLACK)
  put('metal', new BoxGeometry(5.6, 2.6, 1), at(lx, 62.4, 27.5), DARK_SILVER)
  // The shoe for a flash.
  put('black', new BoxGeometry(17, 1.4, 17), at(lx, 91, -5.5), BLACK)
  for (const s of [-1, 1]) {
    put('metal', new BoxGeometry(1.4, 3.6, 17), at(lx + s * 9.2, 92.6, -5.5), SILVER)
    put('metal', new BoxGeometry(3.6, 1, 17), at(lx + s * 8.1, 94.6, -5.5), SILVER)
  }
  put('metal', up(2.2, 0.6, 20), at(lx, 92, -5.5), DARK_SILVER)

  // --- the back: the eyepiece, the door with its hinge, and the socket underneath
  put('black', new BoxGeometry(23, 15, 5), at(lx, 72.5, -16.6), BLACK)
  put('black', new BoxGeometry(19, 11, 1.4), at(lx, 72.5, -19.4), '#3a3a3a')
  put('glass', plain(new PlaneGeometry(12.5, 8)), at(lx, 72.5, -20.15, 0, Math.PI), '#46536a')
  for (const x of [-61, 60]) put('black', new BoxGeometry(0.9, 46, 0.7), at(x, 30.6, -15.2), '#070707')
  put('metal', up(1.5, 45, 16), at(64.6, 30.6, -13.6), DARK_SILVER)
  put('metal', new RingGeometry(3.2, 7, 40), at(lx, -0.004, 0, OUT), DARK_SILVER)
  put('black', new CircleGeometry(3.2, 32), at(lx, -0.004, 0, OUT), '#0c0c0c')

  // --- on top: frame counter and winder, release, speeds; and the rewind
  put('metal', up(10.2, 2.6), at(-57.5, 74.2, -1), SILVER)
  put('black', up(9.4, 5), at(-57.5, 78, -1), BLACK)
  put('black', new BoxGeometry(17, 2.4, 6), at(-49, 76.6, -11.5, 0, 0.34), BLACK)
  put('metal', up(5, 6, 28), at(-43.3, 76, 4.5), SILVER)
  put('metal', up(3, 4.6, 24), at(-43.3, 80.4, 4.5), SILVER)
  put('black', knurl(10, 6.5, 40), at(-30.2, 76.6, -2), BLACK)
  put('black', up(8.8, 1.6), at(-30.2, 80.4, -2), BLACK)
  put('black', knurl(14, 4.6, 56), at(54.5, 75.4, -1), BLACK)
  put('metal', up(12.6, 0.9), at(54.5, 78.1, -1), SILVER)
  put('black', up(9.4, 5.6), at(54.5, 81, -1), BLACK)
  put('metal', new BoxGeometry(17, 1.5, 4.2), at(54.5, 84.2, -1, 0, 0.5), SILVER)
  put('metal', up(1.5, 3.4, 16), at(47.8, 85.6, 2.6), SILVER)
  put('metal', up(2, 2, 18), at(35.5, 73.8, 6), DARK_SILVER)

  // --- left of the lens: preview, self-timer, lens release; right of it, two sockets
  const plug = (r, d, n = 28) => up(r, d, n)
  put('black', new BoxGeometry(5.4, 12, 2), at(-33.6, 47.5, 16), BLACK)
  put('black', plug(4.4, 9), at(-33.8, 45.6, 19.4, OUT), BLACK)
  put('metal', new TorusGeometry(3.4, 0.35, 8, 28), at(-33.8, 45.6, 24), DARK_SILVER)
  put('metal', plug(5.3, 5, 32), at(-33.8, 24, 17.5, OUT), SILVER)
  put('metal', new BoxGeometry(3.4, 13, 2.2), at(-36, 32.5, 18, 0, 0, 0.12), SILVER)
  put('black', new BoxGeometry(2.6, 11.6, 2.5), at(-33.6, 33, 18, 0, 0, 0.12), BLACK)
  put('metal', plug(2.8, 5), at(-28.6, 13, 18.5, OUT), DARK_SILVER)
  for (const y of [25.4, 16]) {
    put('metal', plug(3.5, 1.6), at(44, y, 15.6, OUT), '#b9a273')
    put('metal', new TorusGeometry(2.5, 0.55, 8, 28), at(44, y, 16.6), '#d8c391')
    put('black', plug(1.7, 2.2, 20), at(44, y, 15.8, OUT), '#0c0c0c')
    put('metal', plug(0.7, 2.8, 12), at(44, y, 15.8, OUT), '#d8c391')
  }

  // --- lugs for a strap, and their rings
  for (const s of [-1, 1]) {
    put('metal', plug(3, 5, 24), at(s * 68, 61.6, 11.5, OUT, 0, -s * 0.8), SILVER)
    put('metal', new SphereGeometry(2.4, 18, 12), at(s * 70, 61.6, 13.6), SILVER)
    const loop = new CatmullRomCurve3([[0, 1.6], [-4.6, -5.5], [-6, -11], [-4.4, -13.6], [4.4, -13.6], [6, -11], [4.6, -5.5]]
      .map(([x, y]) => new Vector3(x, y, 0)), true, 'catmullrom', 0.35)
    put('metal', new TubeGeometry(loop, 64, 0.85, 10, true), at(s * 71.6, 61, 13.8, 0.06, s * 0.5, s * 0.16), SILVER)
  }

  // --- the lens, ring by ring out to the glass
  const from = (z0, z1) => at(lx, ly, (z0 + z1) / 2, OUT)
  const barrel = (into, r, z0, z1, c) => put(into, up(r, z1 - z0, 72), from(z0, z1), c)
  barrel('metal', 31, 26, 29.2, SILVER)
  put('black', knurl(31.4, 3.4, 72, 0.7), from(29.2, 32.6), BLACK)
  barrel('black', 31, 32.6, 38.2, BLACK)
  barrel('metal', 30.6, 38.2, 39, SILVER)
  for (let i = 0; i < 3; i++) {
    barrel('black', 30.4, 39 + i * 4.3, 43.3 + i * 4.3, '#101010')
    put('black', knurl(31.5, 3.6, 60, 0.9), from(39.3 + i * 4.3, 42.9 + i * 4.3), BLACK)
  }
  barrel('metal', 30.3, 51.9, 52.7, SILVER)
  const rim = new LatheGeometry([[29.8, 52.7], [29.8, 57], [29, 58], [26.6, 58], [26.2, 57.4], [26.2, 53.4]]
    .map(([r, z]) => new Vector2(r, z)), 80)
  put('black', rim, at(lx, ly, 0, OUT), '#141414')
  // Where you hang the lens on, by feel: a dab of paint.
  put('black', new SphereGeometry(1.5, 14, 10), at(lx - 22.9, ly + 20.9, 31), '#e9e3a4')

  const face = new RingGeometry(16.6, 26.4, 80, 4)
  const f = face.attributes.position
  for (let i = 0; i < f.count; i++) {
    const r = Math.hypot(f.getX(i), f.getY(i))
    face.attributes.uv.setXY(i, 0.5 + f.getX(i) / 53, 0.5 + f.getY(i) / 53)
    // Not so deep that the end of the barrel behind comes through.
    f.setZ(i, r > 21 ? 0 : -(21 - r) * 0.2)
  }
  face.computeVertexNormals()
  put('print', show(face, CELLS.face), at(lx, ly, 54))
  // The front element, bulging a little.
  const R = 32
  const bulge = new SphereGeometry(R, 40, 10, 0, Math.PI * 2, 0, Math.asin(17 / R)).rotateX(OUT)
  const b = bulge.attributes.position
  for (let i = 0; i < b.count; i++) bulge.attributes.uv.setXY(i, 0.5 + b.getX(i) / 34.4, 0.5 + b.getY(i) / 34.4)
  put('glass', show(bulge, CELLS.glass), at(lx, ly, 53 - R * Math.cos(Math.asin(17 / R))))

  // --- what is written on it
  const label = (cell, w, h, m) => put('print', show(new PlaneGeometry(w, h), CELLS[cell]), m)
  label('kx', 17.6, 5.5, at(-41.5, 64.4, 15.62))
  label('pentax', 39, 5.5, at(lx, 69, 28.12))
  label('asahi', 17.5, 2.6, at(lx, 74.9, 27.4, -0.26))
  label('mark', 8.5, 8.5, at(lx, 85.6, 16.85, -0.996))
  label('dial', 17.2, 17.2, at(-30.2, 81.32, -2, -OUT))
  label('counter', 17, 17, at(-57.5, 80.62, -1, -OUT))
  const stops = new CylinderGeometry(31.12, 31.12, 5, 72, 1, true)
  put('print', show(stops, CELLS.stops), from(32.9, 37.9))

  return Object.fromEntries(Object.entries(made).map(([k, a]) => [k, a.build()]))
}

/** Two rolls of film, standing to the left of it. Same millimetres. */
export function film() {
  const build = new Assembly()
  const put = (g, m, c) => { build.add(g, m, c); g.dispose() }
  for (const [x, z, c] of [[-92, 27, '#c08a22'], [-116, 12, '#2f5a45']]) {
    put(new CylinderGeometry(12.4, 12.4, 43, 32), at(x, 22, z), c)
    put(new CylinderGeometry(12.5, 12.5, 9, 32), at(x, 30, z), '#e8e0cc')
    for (const y of [1, 43.4]) put(new CylinderGeometry(12.8, 12.8, 2, 32), at(x, y, z), '#1b1b1b')
    put(new CylinderGeometry(4.6, 4.6, 6, 20), at(x, 46.5, z), '#1b1b1b')
  }
  return build.build()
}

const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif'

/** Everything that is written on it, on one sheet. */
export function paintPrint(ctx) {
  ctx.clearRect(0, 0, SHEET, SHEET)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  /** Writes `text` in the middle of a cell, `wide` times as wide as it would be. */
  const write = (cell, text, font, colour, wide = 1) => {
    const [x0, y0, x1, y1] = CELLS[cell]
    ctx.save()
    ctx.translate((x0 + x1) / 2, (y0 + y1) / 2 + 3)
    ctx.scale(wide, 1)
    ctx.font = `${font} ${SANS}`
    ctx.fillStyle = colour
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }
  write('kx', 'KX', '500 78px', '#161616', 1.7)
  write('pentax', 'PENTAX', '600 72px', '#161616', 1.55)
  write('asahi', 'ASAHI', '400 34px', '#262626', 1.75)

  // Letters set round a circle, the first at angle `a`, clockwise from the top.
  const round = (text, cx, cy, r, a, step, colour) => {
    ctx.fillStyle = colour
    for (const ch of text) {
      const half = (ctx.measureText(ch).width / r) * 0.5 + step / 2
      a += half
      ctx.save()
      ctx.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r)
      ctx.rotate(a)
      ctx.fillText(ch, 0, 0)
      ctx.restore()
      a += half
    }
  }

  // The ring round the glass: lettering, then steps down to the element.
  const c = 256
  ctx.fillStyle = '#111111'
  ctx.beginPath(); ctx.arc(c, c, 256, 0, 7); ctx.fill()
  for (let r = 160; r < 200; r += 7) {
    ctx.strokeStyle = `rgba(150,150,150,${0.12 + ((r / 7) % 2) * 0.1})`
    ctx.lineWidth = 1.6
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.stroke()
  }
  ctx.font = `500 27px ${SANS}`
  round('SMC PENTAX-M 1:1.7 50mm', c, c, 226, 0.75, 0.018, '#e9e9e6')
  round('ASAHI OPT. CO., JAPAN', c, c, 226, -2.05, 0.018, '#e9e9e6')

  // The glass: deep, with the coating giving back a window in amber.
  const [gx, gy] = [640, 128]
  const deep = ctx.createRadialGradient(gx, gy, 10, gx, gy, 128)
  deep.addColorStop(0, '#1d1418'); deep.addColorStop(0.6, '#0b1620'); deep.addColorStop(0.86, '#12303a'); deep.addColorStop(1, '#040607')
  ctx.fillStyle = deep
  ctx.fillRect(512, 0, 256, 256)
  const amber = ctx.createLinearGradient(gx, 84, gx, 170)
  amber.addColorStop(0, 'rgba(92,34,14,0.9)'); amber.addColorStop(0.45, 'rgba(142,68,30,0.85)'); amber.addColorStop(0.55, 'rgba(104,42,20,0.85)'); amber.addColorStop(1, 'rgba(52,18,18,0.7)')
  ctx.fillStyle = amber
  ctx.beginPath()
  ctx.moveTo(582, 96); ctx.quadraticCurveTo(gx, 78, 698, 96); ctx.quadraticCurveTo(706, 128, 694, 158)
  ctx.quadraticCurveTo(gx, 172, 586, 158); ctx.quadraticCurveTo(576, 128, 582, 96)
  ctx.fill()
  ctx.strokeStyle = 'rgba(120,170,190,0.35)'
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.arc(gx, gy, 104, 0.4, 2.4); ctx.stroke()

  // Shutter speeds.
  ctx.fillStyle = '#191919'
  ctx.beginPath(); ctx.arc(896, 128, 127, 0, 7); ctx.fill()
  ctx.font = `600 27px ${SANS}`
  ;['1000', '500', '250', '125', '60', '30', '15', '8', '4', '2', '1', 'B'].forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2
    ctx.save()
    ctx.translate(896 + Math.sin(a) * 100, 128 - Math.cos(a) * 100)
    ctx.rotate(a)
    ctx.fillStyle = n === '60' ? '#e08a3c' : '#efefec'
    ctx.fillText(n, 0, 0, 46)
    ctx.restore()
  })
  // The frame counter, in its window.
  ctx.fillStyle = '#141414'
  ctx.beginPath(); ctx.arc(832, 320, 63, 0, 7); ctx.fill()
  ctx.font = `600 17px ${SANS}`
  ctx.fillStyle = '#efefec'
  ;['S', '·', '0', '·', '5'].forEach((n, i) => ctx.fillText(n, 800 + i * 16, 290))
  // The maker's old mark, only just there.
  ctx.strokeStyle = 'rgba(40,40,40,0.4)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(960, 268); ctx.lineTo(1006, 300); ctx.lineTo(996, 358); ctx.lineTo(924, 358); ctx.lineTo(914, 300); ctx.closePath()
  ctx.moveTo(960, 268); ctx.lineTo(936, 358); ctx.moveTo(960, 268); ctx.lineTo(984, 358); ctx.moveTo(928, 326); ctx.lineTo(992, 326)
  ctx.stroke()

  // Apertures, read from behind the camera, so in the middle of the strip.
  ctx.fillStyle = '#191919'
  ctx.fillRect(0, 640, 1024, 64)
  ctx.font = `600 34px ${SANS}`
  ;['22', '16', '11', '8', '5.6', '4', '2.8', '2', '1.7'].forEach((n, i) => {
    ctx.fillStyle = i === 4 ? '#e08a3c' : '#efefec'
    ctx.fillText(n, 512 + (i - 4) * 50, 672)
  })
}

/** Leatherette, as height: wrinkles that run mostly along it. Wraps. */
export function paintLeather(ctx, w, h, rnd) {
  ctx.fillStyle = '#9a9a9a'
  ctx.fillRect(0, 0, w, h)
  ctx.lineCap = 'round'
  for (let i = 0; i < 520; i++) {
    const [x, y] = [rnd() * w, rnd() * h]
    const len = 10 + rnd() * 34
    const steep = rnd() < 0.24
    const [dx, dy] = steep ? [(rnd() - 0.5) * 8, len * 0.5] : [len, (rnd() - 0.5) * 9]
    ctx.strokeStyle = `rgba(20,20,20,${0.25 + rnd() * 0.45})`
    ctx.lineWidth = 1.2 + rnd() * 1.8
    for (const ox of [-w, 0, w]) {
      for (const oy of [-h, 0, h]) {
        if (x + ox > w + 50 || x + ox < -50 || y + oy > h + 50 || y + oy < -50) continue
        ctx.beginPath()
        ctx.moveTo(x + ox, y + oy)
        ctx.quadraticCurveTo(x + ox + dx / 2, y + oy + dy / 2 + (steep ? 0 : 3), x + ox + dx, y + oy + dy)
        ctx.stroke()
      }
    }
  }
}
