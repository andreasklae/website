import { along, clamp, curve, hatch, lerp, pick, shape } from './brush.js'

// The birds. Each is drawn facing left, standing or perched with its feet at
// 0, 0, about a hundred units tall, and placed by the scene.

/** Scalloped plumage inside an outline, lying the way the bird does. */
function plumage(ctx, rng, outline, { base, colours, edge, size, angle }) {
  shape(ctx, outline, base)
  ctx.save()
  ctx.beginPath()
  curve(ctx, outline, true)
  ctx.clip()
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1])
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
  const reach = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy) + size
  ctx.translate(cx, cy)
  ctx.rotate(angle)
  // Rows from the tail towards the head, so each overlaps the one behind it.
  let odd = 0
  for (let u = reach; u > -reach; u -= size * 0.72, odd ^= 1) {
    for (let v = -reach; v < reach; v += size * 0.95) {
      const y = v + odd * size * 0.48
      ctx.beginPath()
      ctx.moveTo(u - size, y - size * 0.42)
      ctx.bezierCurveTo(u + size * 0.25, y - size * 0.5, u + size * 0.45, y - size * 0.15, u + size * 0.5, y)
      ctx.bezierCurveTo(u + size * 0.45, y + size * 0.15, u + size * 0.25, y + size * 0.5, u - size, y + size * 0.42)
      ctx.closePath()
      ctx.fillStyle = pick(rng, colours)
      ctx.fill()
      ctx.globalAlpha = 0.55
      ctx.strokeStyle = edge
      ctx.lineWidth = size * 0.07
      ctx.stroke()
      ctx.globalAlpha = 1
      // The shaft, which is what stops a feather being a fish scale.
      ctx.beginPath()
      ctx.moveTo(u - size * 0.3, y - size * 0.05)
      ctx.lineTo(u + size * 0.42, y)
      ctx.lineTo(u - size * 0.3, y + size * 0.05)
      ctx.fillStyle = base
      ctx.fill()
    }
  }
  ctx.rotate(-angle)
  // Round, not flat: light from above on the breast side, shade under the back.
  const g = ctx.createLinearGradient(-reach * 0.4, -reach * 0.6, reach * 0.45, reach * 0.65)
  g.addColorStop(0, 'rgba(255,240,210,0.22)')
  g.addColorStop(0.45, 'rgba(120,85,50,0)')
  g.addColorStop(1, 'rgba(50,30,18,0.5)')
  ctx.fillStyle = g
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2)
  ctx.restore()
}

/** Long feathers side by side: wings, tails and crests. */
function quills(ctx, rng, roots, tips, n, width, colours, light) {
  const a = along(roots, n - 1), b = along(tips, n - 1)
  for (let i = 0; i < n; i++) {
    const p = a[i], q = b[i]
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1
    const nx = -(q.y - p.y) / l * width, ny = (q.x - p.x) / l * width
    const at = (t, s) => [lerp(p.x, q.x, t) + nx * s, lerp(p.y, q.y, t) + ny * s]
    ctx.beginPath()
    ctx.moveTo(...at(0, -0.3))
    ctx.bezierCurveTo(...at(0.3, -0.6), ...at(0.8, -0.6), ...at(1, 0))
    ctx.bezierCurveTo(...at(0.85, 0.6), ...at(0.3, 0.55), ...at(0, 0.3))
    ctx.closePath()
    ctx.fillStyle = colours[i % colours.length]
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(...at(0.05, -0.2))
    ctx.quadraticCurveTo(...at(0.6, -0.55), ...at(0.97, -0.05))
    ctx.quadraticCurveTo(...at(0.6, -0.2), ...at(0.05, -0.05))
    ctx.closePath()
    ctx.fillStyle = light
    ctx.fill()
  }
}

function eye(ctx, x, y, r, ring = '#e8d5a8') {
  for (const [k, c] of [[1.6, ring], [1, '#1d1712'], [0.3, '#fff2d6']]) {
    ctx.beginPath()
    ctx.arc(x - (k < 1 ? r * 0.3 : 0), y - (k < 1 ? r * 0.3 : 0), r * k, 0, 7)
    ctx.fillStyle = c
    ctx.fill()
  }
}

function stroke(ctx, pts, width, colour) {
  ctx.beginPath()
  curve(ctx, pts)
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.strokeStyle = colour
  ctx.stroke()
}

function foot(ctx, x, y, s, colour) {
  for (const dx of [-1, -0.35, 0.6]) stroke(ctx, [[x, y - s * 0.4], [x + dx * s * 0.6, y - s * 0.35], [x + dx * s, y]], s * 0.2, colour)
}

export function cockatoo(ctx, rng) {
  const cream = ['#f3e8d3', '#eadcc2', '#e4d2b4']
  quills(ctx, rng, [[8, -8], [22, -10]], [[14, 44], [27, 40]], 5, 8, ['#dcc7a6', '#e9d9bd'], '#f6ecd8')
  quills(ctx, rng, [[-7, -95], [0, -98], [8, -95]], [[4, -126], [22, -124], [32, -106]], 6, 7, ['#c9705a', '#e6b79c', '#d98d74'], '#f7ead6')
  const body = [[-3, -99], [8, -97], [14, -86], [17, -72], [25, -52], [28, -28], [24, -6], [14, 4], [0, 3], [-12, -10], [-17, -32], [-15, -52], [-9, -66], [-13, -76], [-12, -91]]
  plumage(ctx, rng, body, { base: '#eadcc3', colours: cream, edge: '#cdb893', size: 8, angle: 1.35 })
  hatch(ctx, rng, 26, '#c3ab86', () => [lerp(-13, -2, rng()), lerp(-44, 0, rng()), 1.3 + rng() * 0.3, 11, 1])
  plumage(ctx, rng, [[4, -66], [17, -62], [27, -40], [29, -18], [25, 2], [14, -8], [5, -28], [0, -50]], {
    base: '#dcc8a5', colours: ['#eee0c6', '#e2cfae', '#d5be98'], edge: '#a98f6b', size: 7.5, angle: 1.25,
  })
  quills(ctx, rng, [[8, -26], [24, -24]], [[17, 14], [28, 8]], 5, 6, ['#cfb78f', '#e1cda9'], '#f3e7cf')
  shape(ctx, [[-11, -89], [-18, -86], [-21, -78], [-17, -72], [-15, -77], [-10, -79]], '#4a4238')
  shape(ctx, [[-13, -87], [-18, -84], [-19, -79], [-15, -82]], '#80735f')
  eye(ctx, -4, -87, 1.7, '#d9b79a')
  foot(ctx, -6, 6, 8, '#5b4a3a')
  foot(ctx, 7, 6, 8, '#5b4a3a')
}

export function hawk(ctx, rng) {
  const brown = ['#9b8160', '#7f6749', '#b59a75']
  quills(ctx, rng, [[24, -14], [34, -20]], [[48, 24], [62, 16]], 5, 9, ['#5f4a34', '#87694a'], '#b79a70')
  quills(ctx, rng, [[2, -64], [18, -70], [30, -62]], [[34, -96], [62, -76], [66, -40]], 9, 9, ['#6a523a', '#8f7352', '#5b4632'], '#c0a57d')
  plumage(ctx, rng, [[-22, -78], [-10, -82], [6, -72], [24, -56], [34, -34], [30, -12], [14, 0], [-4, -2], [-14, -18], [-16, -40], [-20, -58], [-28, -66]], {
    base: '#a98d68', colours: ['#c0a57e', '#a68a65', '#d0b891'], edge: '#6b5239', size: 8.5, angle: 1.1,
  })
  plumage(ctx, rng, [[-4, -62], [14, -66], [34, -48], [46, -20], [50, 4], [34, -6], [16, -18], [2, -40]], {
    base: '#7d6447', colours: brown, edge: '#4d3a28', size: 8, angle: 0.95,
  })
  quills(ctx, rng, [[14, -28], [36, -22]], [[42, 22], [56, 12]], 6, 7, ['#5a4530', '#7b6144'], '#ab8e66')
  shape(ctx, [[-23, -76], [-31, -74], [-35, -65], [-30, -67], [-25, -67]], '#3b3128')
  eye(ctx, -19, -74, 1.8, '#dcb45f')
  foot(ctx, -4, 6, 11, '#a5803f')
  foot(ctx, 12, 6, 11, '#a5803f')
}

/** A bird of prey stooping across the sky, both wings out. */
export function eagle(ctx, rng) {
  const c = ['#6b472c', '#875b38', '#553723']
  quills(ctx, rng, [[-26, -8], [-4, -16]], [[-66, -74], [-14, -72]], 8, 13, c, '#b98a59')
  quills(ctx, rng, [[52, -4], [58, 6]], [[96, -24], [100, 4]], 6, 10, ['#5b3b25', '#7d5434'], '#b08152')
  plumage(ctx, rng, [[-58, 8], [-44, -4], [-22, -12], [10, -14], [44, -8], [62, 0], [44, 10], [12, 16], [-20, 18], [-44, 18]], {
    base: '#8f6340', colours: ['#a87a50', '#8c603d', '#bd9064'], edge: '#553622', size: 8.5, angle: 0.05,
  })
  quills(ctx, rng, [[-28, -4], [0, -8], [18, -2]], [[40, -84], [112, -78], [150, -44]], 14, 14, c, '#c0925f')
  plumage(ctx, rng, [[-36, 2], [-20, -20], [10, -42], [58, -58], [84, -54], [54, -28], [24, -4], [-6, 8]], {
    base: '#7c5334', colours: ['#94683f', '#7a5133', '#ab7d50'], edge: '#4c301d', size: 8, angle: -0.35,
  })
  shape(ctx, [[-56, 4], [-64, 6], [-68, 14], [-62, 12], [-56, 13]], '#33261c')
  eye(ctx, -50, 5, 1.8, '#dcae57')
  for (const x of [22, 30]) foot(ctx, x, 21, 9, '#a0763a')
}

/** Small and pale, crossing the gap between two trees. */
export function dove(ctx, rng) {
  const c = ['#c9a97c', '#b08d62', '#d9bd92']
  quills(ctx, rng, [[24, -4], [28, 4]], [[56, -10], [58, 6]], 4, 8, c, '#ecd8b2')
  quills(ctx, rng, [[-8, -6], [8, -8]], [[-14, -44], [22, -40]], 6, 9, ['#a5835a', '#bd9c6f'], '#e6cfa6')
  plumage(ctx, rng, [[-34, -8], [-24, -13], [-6, -11], [16, -8], [30, 0], [14, 8], [-8, 9], [-24, 3]], {
    base: '#cdb084', colours: ['#dcc399', '#c7a878', '#e6d1aa'], edge: '#977349', size: 6, angle: 0.05,
  })
  quills(ctx, rng, [[-12, -5], [12, -5]], [[14, -46], [50, -28]], 8, 9, ['#a27f55', '#c2a172'], '#ecd6ac')
  shape(ctx, [[-33, -8], [-42, -4], [-33, -3]], '#6b4d33')
  eye(ctx, -28, -8, 1.4)
}

/** The big speckled fowl in the foreground. */
export function fowl(ctx, rng) {
  const legs = '#6d5f49'
  for (const x of [-4, 16]) { stroke(ctx, [[x, -34], [x + 2, -16], [x - 1, 0]], 4, legs); foot(ctx, x - 1, 4, 12, legs) }
  quills(ctx, rng, [[44, -64], [50, -46], [42, -36]], [[86, -44], [92, -22], [78, -8]], 9, 11, ['#2d2a22', '#4a4335', '#3a352a'], '#8a7a58')
  plumage(ctx, rng, [[-36, -72], [-26, -88], [-4, -92], [22, -86], [46, -68], [54, -48], [40, -32], [12, -24], [-14, -28], [-32, -46]], {
    base: '#5c543f', colours: ['#73684c', '#514a38', '#978662', '#645b45'], edge: '#2a251c', size: 10, angle: 0.35,
  })
  hatch(ctx, rng, 54, '#c2ad7e', () => {
    const a = rng() * 6.28, r = Math.sqrt(rng())
    return [4 + Math.cos(a) * r * 36, -60 + Math.sin(a) * r * 25, 0.4 + rng() * 0.3, 5, 1.7]
  })
  plumage(ctx, rng, [[-10, -80], [14, -80], [42, -62], [58, -42], [36, -38], [10, -44], [-8, -60]], {
    base: '#7c6c4e', colours: ['#a08c65', '#7a6a4c', '#c0ab7e'], edge: '#2c261c', size: 9, angle: 0.45,
  })
  quills(ctx, rng, [[8, -50], [34, -44]], [[52, -30], [68, -34]], 6, 8, ['#3a3428', '#5b503b'], '#a8936a')
  plumage(ctx, rng, [[-52, -136], [-44, -138], [-37, -130], [-35, -112], [-27, -92], [-18, -78], [-32, -64], [-42, -82], [-47, -104], [-52, -120]], {
    base: '#8d806a', colours: ['#a89a80', '#8a7c64', '#c4b698'], edge: '#574c3b', size: 6.5, angle: 1.2,
  })
  shape(ctx, [[-56, -138], [-46, -142], [-38, -134], [-41, -124], [-51, -124], [-57, -130]], '#cfc0a2')
  shape(ctx, [[-56, -133], [-67, -127], [-55, -126]], '#4f4334')
  shape(ctx, [[-53, -124], [-48, -124], [-47, -110], [-51, -107], [-54, -114]], '#a5523c')
  eye(ctx, -49, -133, 1.9)
}

/** A pheasant, copper and pink, with the long barred tail. */
export function pheasant(ctx, rng) {
  quills(ctx, rng, [[20, -30], [30, -26]], [[96, 18], [122, 22]], 5, 7, ['#8d5a37', '#b67b50', '#6f452b'], '#dcb084')
  for (let i = 0; i < 8; i++) stroke(ctx, [[36 + i * 9, -21 + i * 5], [39 + i * 9, -14 + i * 5]], 1.3, '#4b2f1e')
  for (const x of [-6, 5]) { stroke(ctx, [[x, -16], [x, 0]], 2.6, '#8a6a43'); foot(ctx, x, 3, 8, '#8a6a43') }
  plumage(ctx, rng, [[-30, -58], [-20, -54], [-2, -52], [20, -40], [32, -26], [18, -14], [-4, -10], [-20, -18], [-30, -36]], {
    base: '#b9714e', colours: ['#cc8a63', '#b56b48', '#dba27c'], edge: '#7a4229', size: 7, angle: 0.5,
  })
  plumage(ctx, rng, [[-8, -48], [10, -44], [28, -30], [36, -20], [16, -20], [-4, -30]], {
    base: '#4f5a55', colours: ['#6f7a6c', '#47544f', '#c5a878'], edge: '#26302e', size: 6.5, angle: 0.55,
  })
  shape(ctx, [[-38, -78], [-28, -82], [-21, -74], [-20, -58], [-26, -48], [-34, -54], [-37, -66]], '#d8a27e')
  hatch(ctx, rng, 14, '#9f5437', () => [-29 + (rng() - 0.5) * 11, -58 + (rng() - 0.5) * 14, 1.4, 7, 1.3])
  quills(ctx, rng, [[-28, -80], [-23, -76]], [[-12, -86], [-9, -74]], 3, 4, ['#c9803f', '#e0ab5d'], '#f1d290')
  shape(ctx, [[-37, -75], [-47, -70], [-37, -69]], '#d9bd84')
  eye(ctx, -31, -74, 1.5, '#b04a34')
}

/** Slim, blue-winged, with a tail as long as itself. */
export function parrot(ctx, rng) {
  quills(ctx, rng, [[8, -6], [14, -8]], [[30, 70], [40, 58]], 4, 6, ['#2d4d5b', '#567680', '#23404d'], '#a7b7a6')
  plumage(ctx, rng, [[-6, -72], [4, -74], [11, -66], [14, -48], [19, -24], [16, -4], [6, 2], [-6, -8], [-10, -28], [-8, -48], [-10, -62]], {
    base: '#d9be8e', colours: ['#e7d1a5', '#d3b480', '#c79a6c'], edge: '#a27c50', size: 6, angle: 1.35,
  })
  plumage(ctx, rng, [[2, -52], [12, -50], [19, -28], [20, -4], [12, -6], [4, -24]], {
    base: '#3e6170', colours: ['#54798a', '#35586a', '#8aa19c'], edge: '#1f3a47', size: 6, angle: 1.3,
  })
  shape(ctx, [[-8, -70], [-15, -66], [-13, -59], [-8, -62]], '#40372c')
  eye(ctx, -3, -67, 1.4)
  foot(ctx, 0, 4, 6, '#5b4a3a')
}

/** A white bird on the water, one wing lifted. */
export function swimmer(ctx, rng) {
  const c = ['#e9dcc4', '#d9c8a8', '#f3ead6']
  quills(ctx, rng, [[6, -20], [30, -14]], [[38, -46], [66, -20]], 8, 9, ['#d3c09c', '#e8dabc'], '#f8efdc')
  plumage(ctx, rng, [[-36, -18], [-24, -26], [-2, -28], [24, -22], [46, -10], [34, 0], [0, 3], [-26, 0]], {
    base: '#e4d5b9', colours: c, edge: '#bda680', size: 7.5, angle: 0.15,
  })
  shape(ctx, [[-42, -46], [-32, -50], [-25, -42], [-24, -28], [-20, -16], [-32, -12], [-37, -26], [-40, -36]], '#eee2ca')
  shape(ctx, [[-41, -43], [-52, -37], [-40, -36]], '#8c6a42')
  eye(ctx, -35, -43, 1.5)
  ctx.globalAlpha = 0.8
  hatch(ctx, rng, 16, '#e9e0c4', () => [lerp(-55, 60, rng()), 3 + rng() * 9, 0, 26, 1.3])
  ctx.globalAlpha = 1
}

/** A wader at the river's edge. */
export function crane(ctx, rng) {
  for (const x of [-2, 5]) stroke(ctx, [[x, -36], [x + 1, -18], [x - 1, 0]], 1.8, '#5b4a36')
  quills(ctx, rng, [[12, -46], [16, -38]], [[36, -36], [34, -24]], 4, 6, ['#3c4c50', '#65716a'], '#a9ac93')
  shape(ctx, [[-12, -52], [0, -56], [16, -48], [20, -38], [4, -32], [-10, -38]], '#7d8577')
  hatch(ctx, rng, 14, '#c9c2a2', () => [lerp(-8, 14, rng()), lerp(-50, -36, rng()), 0.3, 8, 1.4])
  stroke(ctx, [[-8, -46], [-17, -58], [-10, -74], [-15, -88]], 4, '#d2c5a4')
  shape(ctx, [[-20, -91], [-13, -94], [-9, -88], [-15, -85]], '#3d3b32')
  stroke(ctx, [[-19, -88], [-33, -83]], 1.8, '#8d6b40')
}

/** Put a bird in the drawing: feet at x, y; `s` its scale; `flip` faces it right. */
export function perch(cartoon, bird, x, y, s, { flip = false, turn = 0 } = {}) {
  const reach = 150 * s
  cartoon.add(x - reach, x + reach, (ctx, rng) => {
    ctx.translate(x, y)
    ctx.scale(flip ? -s : s, s)
    ctx.rotate(clamp(turn, -2, 2))
    bird(ctx, rng)
  })
}
