// node --test frontend/scripts/os/ducks.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FLIGHT, ROUND, TICK, addFloater, createGame, place, pointsFor, setAim, step, struck } from '../../src/features/os/programs/ducks/rules.js'

const run = (g, seconds, input, hz = 60) => {
  for (let i = 0; i < Math.round(seconds * hz); i++) step(g, 1 / hz, input)
  return g
}
const middle = (g, f) => {
  const p = place(f, g.t)
  return [p.x, p.top + 4]
}
const still = (g, kind, size, x, layer) => Object.assign(addFloater(g, kind, size, x, 1, layer), { vx: 0 })

test('a shot on a duck scores and tips it over; a shot on open water only splashes', () => {
  const g = createGame(1, { empty: true })
  const duck = still(g, 'duck', 'l', 100, 6)
  setAim(g, 250, 160)
  run(g, TICK + FLIGHT + 0.02, { fire: true }, 120)
  assert.equal(g.score, 0)
  assert.ok(g.effects.some((e) => e.kind === 'splash'))

  setAim(g, ...middle(g, duck))
  run(g, 0.4, { fire: true })
  assert.equal(g.score, pointsFor('duck', 'l'), 'one duck pays once, however long the burst')
  assert.notEqual(duck.hitAt, null)
})

test('farther is worth more, gold most of all, and friends cost without coming to harm', () => {
  assert.ok(pointsFor('duck', 's') > pointsFor('duck', 'l'))
  assert.ok(pointsFor('gold', 'm') > pointsFor('duck', 's'))
  const g = createGame(1, { empty: true })
  g.score = 100
  const seal = still(g, 'seal', 'l', 160, 6)
  setAim(g, ...middle(g, seal))
  run(g, 0.5, { fire: true })
  assert.equal(g.score, 100 + pointsFor('seal', 'l'))
  assert.ok(g.floaters.includes(seal) && seal.hitAt === null)
})

test('where two overlap, the nearer one takes the shot', () => {
  const g = createGame(1, { empty: true })
  const far = still(g, 'target', 'l', 160, 6)
  const near = still(g, 'target', 'l', 160, 7)
  const [a, b] = [place(far, 0), place(near, 0)]
  const y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2
  assert.equal(struck(g, 160, y), near)
  assert.equal(struck(g, 160, a.top), far, 'above the near one, the far one still shows')
})

test('the gun overheats if held, stays shut until it has cooled, then fires again', () => {
  const g = createGame(1, { empty: true })
  let t = 0
  while (!g.jammed && t < 20) { run(g, 0.1, { fire: true }); t += 0.1 }
  assert.ok(t > 2 && t < 6, `jammed after ${t.toFixed(1)} s`)
  const shots = g.shots
  run(g, 1, { fire: true })
  assert.equal(g.shots, shots)
  run(g, 1.5, {})
  assert.equal(g.jammed, false)
  run(g, 0.2, { fire: true })
  assert.ok(g.shots > shots)
})

test('a round lasts a minute and then nothing more happens', () => {
  const g = createGame(3)
  run(g, ROUND - 0.5, {})
  assert.equal(g.over, false)
  run(g, 1, {})
  assert.deepEqual([g.over, g.left], [true, 0])
  const t = g.t
  run(g, 1, { fire: true })
  assert.deepEqual([g.t, g.shots], [t, 0])
})

test('30, 60 and 120 Hz play the same round, and a stalled frame does not skip it', () => {
  const play = (hz) => {
    const g = createGame(7)
    setAim(g, 100, 140)
    run(g, 6, { fire: true }, hz)
    run(g, 6, { fire: true, dx: 1 }, hz)
    return [g.score, g.shots, g.heat, g.floaters.map((f) => [f.kind, f.x])]
  }
  assert.deepEqual(play(30), play(60))
  assert.deepEqual(play(120), play(60))
  const g = createGame(1)
  step(g, 30, {})
  assert.ok(g.left > ROUND - 0.1)
})
