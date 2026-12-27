// Paper things on the desk: how a sheet turns, and what is printed on them.

import { BufferGeometry, CanvasTexture, Float32BufferAttribute, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'

/** A4, in the room. */
export const SHEET = { w: 1.122, h: 1.587 }

export function canvasTexture(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.minFilter = LinearMipmapLinearFilter
  t.anisotropy = 8
  return t
}

const STEPS = 18

/** A sheet hinged at its left edge, which is x = 0. Bent by `bendSheet`. */
export function sheetGeometry({ w, h } = SHEET) {
  const position = []
  const uv = []
  const index = []
  for (let i = 0; i <= STEPS; i++) {
    for (const v of [0, 1]) {
      position.push((i / STEPS) * w, (v - 0.5) * h, 0)
      uv.push(i / STEPS, v)
    }
    if (i < STEPS) {
      const a = i * 2
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** How far over a turned sheet lies: not quite flat. */
export const TURNED = Math.PI * 0.985

/** Lays the sheet part of the way over: 0 is down on the right, 1 on the left. */
export function bendSheet(geometry, t, w = SHEET.w) {
  const p = geometry.attributes.position
  const over = t * TURNED
  // The hand leads at the free edge, so the middle trails and the sheet bows.
  const bow = Math.sin(Math.PI * t) * 0.95
  let x = 0
  let z = 0
  for (let i = 0; i <= STEPS; i++) {
    p.setX(i * 2, x); p.setZ(i * 2, z)
    p.setX(i * 2 + 1, x); p.setZ(i * 2 + 1, z)
    const a = over + bow * (0.5 - (i + 0.5) / STEPS)
    x += (Math.cos(a) * w) / STEPS
    z += (Math.sin(a) * w) / STEPS
  }
  p.needsUpdate = true
  geometry.computeVertexNormals()
}

const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", Georgia, serif'

/**
 * The thesis's own front page, as it was on 2026-12-26. The title can change
 * until it is handed in: compare it with page one of the thesis before
 * publishing.
 */
export function paintThesis(ctx, w, h) {
  ctx.fillStyle = '#fbfaf6'
  ctx.fillRect(0, 0, w, h)
  const k = h / 935
  const say = (text, y, size, bold = false) => {
    ctx.font = `${bold ? '700 ' : ''}${size * k}px ${SERIF}`
    ctx.fillText(text, w / 2, y * k)
  }
  ctx.fillStyle = '#111'
  ctx.textAlign = 'center'
  say('The Wrong Question', 243, 29, true)
  say('Agent Productivity as an Infrastructure Problem', 292, 19.6)
  say('Andreas Klæboe', 396, 16.2)
  say('Department of Informatics', 428, 13.4)
  say('University of Oslo', 448, 13.4)
  say('In collaboration with Simula Research Laboratory', 481, 13.4)
  say('Supervisors: Shaukat Ali (Simula Research Laboratory),', 769, 13.4)
  say('Tor Skeie (University of Oslo)', 789, 13.4)
  say('60-credit master’s thesis — June 2027 (draft)', 840, 13.4)

  // And a rubber stamp, not quite straight and not quite evenly inked.
  const stamp = document.createElement('canvas')
  stamp.width = 420
  stamp.height = 170
  const s = stamp.getContext('2d')
  s.strokeStyle = s.fillStyle = '#b3261e'
  s.lineWidth = 9
  s.strokeRect(14, 14, 392, 142)
  s.lineWidth = 3
  s.strokeRect(27, 27, 366, 116)
  s.font = '700 104px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'
  s.textAlign = 'center'
  s.textBaseline = 'middle'
  s.fillText('DRAFT', 210, 90, 330)
  s.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 900; i++) {
    const n = Math.sin(i * 12.9898) * 43758.5453
    const m = Math.sin(i * 78.233) * 12543.123
    s.globalAlpha = 0.25 + (n - Math.floor(n)) * 0.5
    s.fillRect((n - Math.floor(n)) * 420, (m - Math.floor(m)) * 170, 1 + (i % 4), 1 + (i % 3))
  }
  ctx.save()
  ctx.translate(w * 0.72, h * 0.635)
  ctx.rotate(-0.2)
  ctx.globalAlpha = 0.86
  ctx.globalCompositeOperation = 'multiply'
  const sw = w * 0.36
  ctx.drawImage(stamp, -sw / 2, (-sw * 170) / 840, sw, (sw * 170) / 420)
  ctx.restore()
}
