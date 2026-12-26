// node --test frontend/scripts/albums/bookShape.test.mjs
//
// How a leaf turns and how the bound book fits together. The vertex shader in
// lib/leafMaterial.js restates tangentAt; the last test here keeps them level.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  FAN, LEAD, boardThickness, bookThickness, ease, leafThickness, liveRange, pileOffset, tangentAt,
} from '../../src/features/photography/album3d/lib/bookShape.js'
import { depthFor, pageDepthFor } from '../../src/features/photography/album3d/lib/albumDepth.js'

/** Walks along a leaf, returning every point of it as [x, height]. */
function profile(turn, options, steps = 80) {
  const points = [[0, 0]]
  let x = 0
  let z = 0
  for (let i = 0; i < steps; i++) {
    const a = tangentAt((i + 0.5) / steps, turn, options)
    x += Math.cos(a) / steps
    z += Math.sin(a) / steps
    points.push([x, z])
  }
  return points
}

test('a turning leaf never passes through the pages on either side', () => {
  for (const lead of [0, LEAD, LEAD * 1.5]) {
    for (let t = 0; t <= 1.0001; t += 0.02) {
      for (const [, z] of profile(t, { lead, fan: FAN })) {
        assert.ok(z >= -1e-9, `turn ${t.toFixed(2)}, lead ${lead}: ${z}`)
      }
    }
  }
})

test('a leaf at rest is flat, on whichever side it lies', () => {
  for (const turn of [0, 1]) {
    const angles = [0, 0.3, 0.7, 1].map((s) => tangentAt(s, turn, { lead: LEAD, fan: FAN }))
    for (const a of angles) assert.ok(Math.abs(a - angles[0]) < 1e-9, `bent at rest: ${angles}`)
  }
})

test('the free edge leads and the whole leaf only ever goes one way', () => {
  for (let t = 0.05; t < 0.95; t += 0.05) {
    assert.ok(tangentAt(1, t, { lead: LEAD }) >= tangentAt(0, t, { lead: LEAD }), `edge trails at ${t}`)
  }
  for (const s of [0, 0.5, 1]) {
    let previous = -1
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const a = tangentAt(s, t, { lead: LEAD, fan: FAN })
      assert.ok(a >= previous - 1e-9, `went back at s=${s}, t=${t}`)
      previous = a
    }
  }
})

test('the spread being read is on top of both piles', () => {
  const pd = 0.012
  const page = 5
  for (let n = 0; n < 12; n++) {
    // Height above the hinge: a turned leaf's normal points the other way.
    const height = pileOffset(n, page, pd) * (n < page ? -1 : 1)
    assert.ok(height <= 1e-9, `leaf ${n} stands ${height} above the spread`)
  }
})

test('a book is its leaves and two boards, and boards are never the thinner', () => {
  for (const [id, sheets] of [['highlights', 25], ['portugal-2025', 8]]) {
    const depth = depthFor(id)
    const pd = pageDepthFor(sheets, depth)
    assert.ok(boardThickness(pd) >= leafThickness(pd))
    assert.ok(bookThickness(id, sheets) >= depth)
    assert.ok(bookThickness(id, sheets) < depth + 0.06, 'and it still fits the row')
  }
})

test('only a handful of leaves are separate, however long the album', () => {
  for (const sheets of [8, 25, 90]) {
    for (let page = 0; page < sheets; page++) {
      const [lo, hi] = liveRange(page, sheets)
      assert.ok(hi - lo + 1 <= 4, `${hi - lo + 1} live leaves at ${page} of ${sheets}`)
      assert.ok(lo >= 1 && hi <= sheets - 2, 'the boards are not leaves')
    }
  }
})

test('the shader bends a leaf by the same curve', () => {
  const shader = readFileSync(
    new URL('../../src/features/photography/album3d/lib/leafMaterial.js', import.meta.url), 'utf8'
  )
  assert.match(shader, /uTurn \* \( 1\.0 \+ lead \) - lead \* \( 1\.0 - s \)/)
  assert.match(shader, /uFan \+ \( 3\.14159265 - 2\.0 \* uFan \) \* e \* e \* \( 3\.0 - 2\.0 \* e \)/)
  assert.ok(Math.abs(ease(0.3) - 0.3 * 0.3 * (3 - 0.6)) < 1e-12)
})

test('the spine stays behind the hinge while the cover opens', async () => {
  const { bookThickness, ease, spinePose } = await import('../../src/features/photography/album3d/lib/bookShape.js')
  const { depthFor, pageDepthFor } = await import('../../src/features/photography/album3d/lib/albumDepth.js')
  const id = 'portugal-2025'
  const leaves = 8
  const pageDepth = pageDepthFor(leaves, depthFor(id))
  const shut = spinePose(0, 0, leaves, pageDepth)
  assert.ok(Math.abs(shut.length - bookThickness(id, leaves)) < 1e-9)
  assert.ok(Math.abs(shut.angle) < 1e-9)
  for (let t = 0; t <= 1; t += 0.05) {
    const pose = spinePose(Math.PI * ease(t), ease(t), leaves, pageDepth)
    const reach = Math.abs(Math.sin(pose.angle) * pose.length)
    assert.ok(reach < pageDepth * 1.2, `slides ${reach} at ${t}`)
  }
})
