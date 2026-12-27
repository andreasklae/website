// node --test frontend/scripts/room/screen.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  SCREEN, between, browserFrame, browserPage, facingPose, onGlass, pageMatrix, screenMatrix, windowRect,
} from '../../src/features/room/lib/screen.js'
import { BOARD, CASE_BACK_Z, CASE_FRONT_Z, CASE_TOP_Y, ROOM_DEPTH } from '../../src/features/photography/album3d/lib/room.js'
import { DESKTOP, TASKBAR } from '../../src/features/os/lib/screen.js'
import { shrink } from '../../src/features/os/lib/shrink.js'
import { DESK, deskLayout, roomShot, roomStand } from '../../src/features/room/lib/desk.js'

const FOV = 30
const { screen, left, right } = deskLayout(1)
const glass = screenMatrix(screen)

const at = (pose, size) => {
  const c = new PerspectiveCamera(FOV, size.width / size.height, 0.1, 40)
  c.position.copy(pose.position)
  c.lookAt(pose.look)
  c.updateMatrixWorld()
  return c
}
/** Where a page pixel lands, the way a browser applies matrix3d. */
const land = (a, x, y) => {
  const w = a[3] * x + a[7] * y + a[15]
  return [(a[0] * x + a[4] * y + a[12]) / w, (a[1] * x + a[5] * y + a[13]) / w]
}

for (const [width, height] of [[1440, 860], [2560, 1080], [1100, 1300], [1920, 1080]]) {
  test(`face to face, the page is exactly where it was at ${width}x${height}`, () => {
    const size = { width, height }
    const rect = windowRect(width / height)
    const a = pageMatrix(at(facingPose(glass, rect, FOV), size), glass, rect, size, size)
    for (const [x, y] of [[0, 0], [width, 0], [0, height], [width, height], [width / 3, height / 2]]) {
      const [px, py] = land(a, x, y)
      assert.ok(Math.hypot(px - x, py - y) < 0.01, `${x},${y} landed at ${px},${py}`)
    }
  })

  test(`the window keeps the viewport's shape and stays on the glass at ${width}x${height}`, () => {
    const r = windowRect(width / height)
    assert.ok(Math.abs(r.w / r.h - width / height) < 1e-9)
    const f = browserFrame(width / height)
    assert.ok(f.x > 0 && f.y > 0 && f.x + f.w < DESKTOP.w && f.y + f.h < DESKTOP.h - TASKBAR, 'clear of the bar')
  })
}

test('from anywhere, page corners land on the corners of the window', () => {
  const size = { width: 1440, height: 860 }
  const rect = windowRect(1440 / 860)
  const c = at({ position: new Vector3(3, 0.4, 15), look: new Vector3(4.5, -1, 0) }, size)
  const a = pageMatrix(c, glass, rect, size, size)
  for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const p = new Vector3(rect.x + (u - 0.5) * rect.w, rect.y + (0.5 - v) * rect.h, 0)
      .applyMatrix4(glass).project(c)
    const [x, y] = land(a, u * 1440, v * 860)
    assert.ok(Math.hypot(((p.x + 1) / 2) * 1440 - x, ((1 - p.y) / 2) * 860 - y) < 0.01)
  }
})

test('the desktop covers the glass exactly', () => {
  const r = onGlass({ x: 0, y: 0, ...DESKTOP })
  assert.ok(Math.abs(r.w - SCREEN.w) + Math.abs(r.h - SCREEN.h) + Math.abs(r.x) + Math.abs(r.y) < 1e-9)
})

test('put away, the browser is exactly its button in the bar, and the page has stayed in its window', () => {
  const [f, p] = [browserFrame(1.67), browserPage(1.67)]
  const task = { x: 4, y: 738, w: 150, h: 26 }
  const { x, y, sx, sy } = shrink(f, task, 1)
  assert.deepEqual([f.x + x, f.y + y, f.w * sx, f.h * sy].map((v) => +v.toFixed(6)), [4, 738, 150, 26])
  assert.ok(p.x > f.x && p.y > f.y && p.x + p.w < f.x + f.w && p.y + p.h < f.y + f.h)
  const up = shrink(f, task, 0)
  assert.ok(up.x === 0 && up.y === 0 && up.sx === 1 && up.sy === 1)
})

test('nothing to show when the screen is behind you', () => {
  const size = { width: 1440, height: 860 }
  const c = at({ position: new Vector3(6, 0, -8), look: new Vector3(6, 0, -20) }, size)
  assert.equal(pageMatrix(c, glass, windowRect(1.67), size, size), null)
})

test('the screen shrinks at an even rate, and the ends are the ends', () => {
  const near = facingPose(glass, windowRect(1.67), FOV)
  const far = { position: new Vector3(4, 0.4, 16), look: new Vector3(4, -1, 0) }
  const out = { position: new Vector3(), look: new Vector3() }
  const d = [0, 0.25, 0.5, 0.75, 1].map((s) => between(near, far, s, out).position.distanceTo(near.position))
  assert.ok(d[0] < 1e-9)
  assert.ok(out.position.distanceTo(far.position) < 1e-9 && out.look.distanceTo(far.look) < 1e-9)
  for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1])
})

test('the room view has the bookcase and the whole desk in it, whatever the window', () => {
  const [booksLeft, booksRight] = [-1, 1]
  const shot = roomShot(booksLeft, booksRight)
  const { right, front, back } = deskLayout(booksRight)
  const caseLeft = booksLeft - 0.02 - BOARD
  for (const aspect of [0.6, 0.75, 1, 1.2, 1.43, 1.67, 2.4, 3.2]) {
    const { x, distance } = roomStand(shot, FOV, aspect)
    assert.ok(distance < CASE_BACK_Z + ROOM_DEPTH - 1, `inside the room at ${aspect}`)
    // The mouse in each corner, which sways the view.
    for (const [mx, my] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [dx, dy] = [mx * 0.55, my * 0.22]
      const c = new PerspectiveCamera(FOV, aspect, 0.1, 70)
      c.position.set(x + dx, shot.height + dy, distance)
      c.lookAt(x + dx * 0.35, shot.lookY + dy * 0.35, 0)
      c.updateMatrixWorld()
      for (const p of [[caseLeft, 0, CASE_FRONT_Z], [caseLeft, CASE_TOP_Y - 1, CASE_FRONT_Z], [right, DESK.top, front], [right, DESK.top, back]]) {
        const v = new Vector3(...p).project(c)
        assert.ok(Math.abs(v.x) < 0.995, `${p} at ${aspect}, mouse ${mx},${my}: ${v.x.toFixed(3)}`)
      }
    }
  }
})

test('a page narrowed by a scrollbar stays put, and is not stretched', () => {
  const size = { width: 1440, height: 860 }
  const page = { width: 1425, height: 860 }
  const rect = windowRect(page.width / page.height)
  const c = at(facingPose(glass, rect, FOV, (size.width - page.width) / page.height), size)
  const a = pageMatrix(c, glass, rect, size, page)
  for (const [x, y] of [[0, 0], [1425, 0], [0, 860], [1425, 860]]) {
    const [px, py] = land(a, x, y)
    assert.ok(Math.hypot(px - x, py - y) < 0.01, `${x},${y} landed at ${px},${py}`)
  }
})
