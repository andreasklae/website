// node --test frontend/scripts/room/places.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { fitDistance } from '../../src/features/photography/album3d/lib/shelfView.js'
import { deskLamp } from '../../src/features/room/lib/bankersLamp.js'
import { DESK, SCREEN_BOX, deskLayout, deskShot } from '../../src/features/room/lib/desk.js'
import { SCREEN, screenMatrix, windowRect } from '../../src/features/room/lib/screen.js'
import { PHASES, PLACES, useRoom } from '../../src/features/room/lib/store.js'
import { wheelSteps } from '../../src/features/room/lib/wheel.js'

const room = () => useRoom.getState()
const arrive = () => { useRoom.setState({ phase: PHASES.ROOM, place: PLACES.ROOM, over: null, hint: 0 }) }
const ASPECTS = [1.25, 1.6, 1.78, 2.4]

test('one step back at a time, and then the way out is shown', () => {
  arrive()
  room().go(PLACES.DESK)
  room().go(PLACES.SCREEN)
  const said = room().hint
  room().back()
  assert.equal(room().place, PLACES.DESK)
  room().back()
  assert.equal(room().place, PLACES.ROOM)
  assert.equal(room().hint, said)
  room().back()
  assert.equal(room().place, PLACES.ROOM)
  assert.equal(room().hint, said + 1)
})

test('what was pointed at is forgotten on moving, and pointing twice says nothing new', () => {
  arrive()
  room().point(PLACES.DESK)
  let told = 0
  const stop = useRoom.subscribe(() => told++)
  room().point(PLACES.DESK)
  assert.equal(told, 0)
  stop()
  room().go(PLACES.DESK)
  assert.equal(room().over, null)
  room().point(PLACES.SCREEN)
  room().leave()
  assert.equal(room().over, null)
  assert.equal(room().phase, PHASES.LEAVING)
})

test('stepping back leaves the computer on, its power button turns it off, and coming up to it wakes it', () => {
  arrive()
  room().sleep()
  assert.equal(room().asleep, false, 'out of reach')
  room().go(PLACES.DESK)
  room().go(PLACES.SCREEN)
  room().back()
  assert.deepEqual([room().place, room().asleep], [PLACES.DESK, false])
  room().go(PLACES.SCREEN)
  room().sleep()
  assert.deepEqual([room().place, room().asleep], [PLACES.DESK, true])
  room().go(PLACES.SCREEN)
  assert.equal(room().asleep, false)
})

test('one flick of the wheel is one step, however long it coasts', () => {
  const steps = wheelSteps()
  let out = 0
  for (let i = 0; i < 80; i++) out += steps(40, i * 16)
  assert.equal(out, -1)
  assert.equal(steps(-60, 80 * 16 + 500), 1)
})

test('a scroll that began by zooming never ends by leaving', () => {
  const steps = wheelSteps()
  steps(40, 0, true)
  let out = 0
  for (let i = 1; i < 60; i++) out += steps(60, i * 16)
  assert.equal(out, 0)
  assert.equal(steps(60, 2000), -1)
})

const inFrame = (camera, p) => {
  const v = new Vector3(...p).project(camera)
  return Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1
}

test('from the desk you see its top from end to end, the computer and the lamp', () => {
  const layout = deskLayout(1)
  const shot = deskShot(layout)
  for (const aspect of ASPECTS) {
    const camera = new PerspectiveCamera(30, aspect, 0.1, 40)
    camera.position.set(shot.target[0], shot.height, fitDistance(30, aspect, shot.box, shot.pad))
    camera.lookAt(...shot.target)
    camera.updateMatrixWorld()
    assert.ok(camera.position.z > layout.front + 1, 'clear of the desk')
    for (const x of [layout.left, layout.right]) assert.ok(inFrame(camera, [x, DESK.top, layout.back]), `corner ${x} at ${aspect}`)
    assert.ok(inFrame(camera, [layout.screen.position[0], DESK.top + 2.25, 0]), `computer at ${aspect}`)
    assert.ok(inFrame(camera, [layout.lamp[0], DESK.top + 1.9, layout.lamp[2]]), `lamp at ${aspect}`)
    assert.ok(inFrame(camera, [layout.screen.position[0], DESK.top, layout.screen.position[2] + 1.3]), `keyboard at ${aspect}`)
  }
})

test('close up, the whole glass is in view and the page takes up most of it', () => {
  const at = screenMatrix(deskLayout(1).screen)
  for (const aspect of ASPECTS) {
    const camera = new PerspectiveCamera(30, aspect, 0.1, 40)
    const d = fitDistance(30, aspect, SCREEN_BOX, 1)
    camera.position.set(0, 0, d).applyMatrix4(at)
    camera.lookAt(new Vector3().applyMatrix4(at))
    camera.updateMatrixWorld()
    const corner = new Vector3(SCREEN.w / 2, SCREEN.h / 2, 0).applyMatrix4(at)
    assert.ok(inFrame(camera, corner.toArray()), `glass at ${aspect}`)
    const rect = windowRect(aspect)
    // The glass keeps its own shape, so a very wide window gets a flatter page.
    assert.ok(rect.h / (2 * d * Math.tan(Math.PI / 12)) > 0.4, `page at ${aspect}`)
  }
})

test("the lamp's bulb is inside its shade, over the desk", () => {
  const layout = deskLayout(1)
  const { position: [x, y, z], axis } = deskLamp(layout.lamp)
  assert.ok(x > layout.left && x < layout.right && z > layout.back && z < layout.front && y > DESK.top + 1)
  assert.ok(Math.abs(Math.hypot(...axis) - 1) < 1e-9)
})
