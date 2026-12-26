// node --test frontend/scripts/albums/verdure.test.mjs
//
// The wall is a drawing that repeats. What can go wrong without anyone seeing
// it on their own screen: an element cut off at the edge of the repeat, a strip
// that is painted differently from its neighbour, or packed colours that are
// not the ones that were painted.

import test from 'node:test'
import assert from 'node:assert/strict'
import { Cartoon, HEIGHT, WIDTH } from '../../src/features/photography/album3d/lib/verdure/brush.js'
import { encodeBC1 } from '../../src/features/photography/album3d/lib/verdure/bc1.js'
import { drawVerdure } from '../../src/features/photography/album3d/lib/verdure/verdure.js'

const still = { save() {}, restore() {}, translate(x) { this.shift = x } }

test('an element over the edge is painted again on the other side', () => {
  const c = new Cartoon()
  const seen = []
  c.add(WIDTH - 50, WIDTH + 80, (ctx) => seen.push(ctx.shift))
  c.paint({ ...still }, 0, 100)
  assert.deepEqual(seen, [-WIDTH])
  c.paint({ ...still }, WIDTH - 100, WIDTH)
  assert.ok(seen[1] === 0, 'and in its own place')
  c.paint({ ...still }, 200, 300)
  assert.equal(seen.length, 2, 'and nowhere else')
})

test('every strip draws an element from the same dice', () => {
  const c = new Cartoon()
  const rolls = []
  c.add(0, 500, (_, rng) => rolls.push(rng()))
  c.paint({ ...still }, 0, 250)
  c.paint({ ...still }, 250, 500)
  assert.equal(rolls[0], rolls[1])
})

test('the drawing is the same every time, and reaches across its own edge', () => {
  const a = drawVerdure().items, b = drawVerdure().items
  const reach = (list) => list.map((i) => [i.x0, i.x1])
  assert.deepEqual(reach(a), reach(b))
  assert.ok(a.every((i) => Number.isFinite(i.x0) && i.x1 > i.x0))
  assert.ok(a.filter((i) => i.x1 > WIDTH || i.x0 < 0).length > 100, 'the oaks should stand across the join')
  assert.equal(WIDTH / HEIGHT, 2.5)
})

test('packed colours come back as what was painted', () => {
  const read = (bytes) => {
    const w = new Uint16Array(bytes.buffer)
    const rgb = (v) => [(v >> 11) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31]
    const a = rgb(w[0]), b = rgb(w[1]), share = [1, 0, 2 / 3, 1 / 3]
    return Array.from({ length: 16 }, (_, n) => {
      const f = share[(w[2 + (n >> 3)] >> ((n & 7) * 2)) & 3]
      return a.map((v, k) => v * f + b[k] * (1 - f))
    })
  }
  const block = (colour) => Uint8ClampedArray.from({ length: 64 }, (_, i) => (i % 4 === 3 ? 255 : colour(i >> 2)[i % 4]))
  const cases = {
    flat: () => [200, 160, 90],
    'an edge': (n) => (n % 4 < 2 ? [20, 30, 28] : [236, 212, 173]),
    // Red falling as green rises: the box's other diagonal.
    'against the grain': (n) => (n < 8 ? [190, 60, 40] : [60, 130, 140]),
  }
  for (const [name, colour] of Object.entries(cases)) {
    const out = new Uint8Array(8)
    encodeBC1(block(colour), 4, 4, out, 0, 8)
    read(out).forEach((got, n) => got.forEach((v, k) =>
      assert.ok(Math.abs(v - colour(n)[k]) < 16, `${name}: pixel ${n} is ${got.map(Math.round)}, not ${colour(n)}`)))
  }
})
