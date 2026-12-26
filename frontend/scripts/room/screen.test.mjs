// node --test frontend/scripts/room/screen.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  SCREEN, between, facingPose, pageMatrix, screenMatrix, windowRect,
} from '../../src/features/room/lib/screen.js'
import { deskLayout, roomShot } from '../../src/features/room/lib/desk.js'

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
    assert.ok(r.w <= SCREEN.w && r.h + r.bar <= SCREEN.h)
    assert.ok(r.y + r.h / 2 + r.bar < SCREEN.h / 2 && r.y - r.h / 2 > -SCREEN.h / 2)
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

test('the room view takes in the bookcase and the whole desk', () => {
  const shot = roomShot(-1, 1)
  assert.ok(right > left)
  assert.ok(shot.target[0] - shot.box[0] / 2 < -1 && shot.target[0] + shot.box[0] / 2 > right)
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
