// node --test frontend/scripts/os/rocket.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, collides, laneX, newGame, BAND, FULL, H, HOME, STEP, W } from '../../src/features/os/programs/rocket/game.js'
import { CLEARANCE, findRoute } from '../../src/features/os/programs/rocket/route.js'
import { hasGlyph } from '../../src/features/os/programs/rocket/font.js'
import { TEXT } from '../../src/features/os/programs/rocket/text.js'

/** Steers for the open lane with nothing but the keys a player has. */
const pilot = (game) => {
  const aim = laneX(game, game.dist + HOME - game.y) - game.x
  return { left: aim < -0.5, right: aim > 0.5 }
}

test('there is always a way through, at every difficulty and height', () => {
  for (let seed = 1; seed <= 40; seed++) {
    for (const height of [BAND.top, HOME, BAND.bottom]) {
      const game = newGame(seed)
      // Climbing first, before anything has arrived.
      game.y = height
      let met = 0
      while (game.dist < FULL * 1.5 && !game.crashed) {
        advance(game, pilot(game), 1 / 60)
        met = Math.max(met, game.rocks.length)
      }
      assert.ok(!game.crashed, `seed ${seed} at ${height} is blocked at ${Math.round(game.dist)}`)
      assert.ok(met > 8, 'and it was not an empty sky')
    }
  }
})

test('sitting still is not a way through', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const game = newGame(seed)
    while (game.dist < FULL && !game.crashed) advance(game, {}, 1 / 60)
    assert.ok(game.crashed, `seed ${seed}`)
  }
})

test('a rock is hit when it touches the rocket, and not beside it', () => {
  const game = newGame()
  const at = (dx, dy, r = 5) => collides(game, [{ x: game.x + dx, d: game.dist + HOME - (game.y + dy), r }])
  assert.ok(at(0, 0))
  assert.ok(at(8, 2), 'the side of the body')
  assert.ok(at(0, -10), 'the nose')
  assert.ok(!at(9, 2))
  assert.ok(!at(8, -8), 'the nose is narrower than the body')
  assert.ok(!at(0, -12))
})

test('it plays the same at 60 and 120 Hz', () => {
  const play = (hz) => {
    const game = newGame(7)
    for (let i = 0; i < hz * 6; i++) {
      // The keys change on the half second, which both rates land on.
      const phase = Math.floor(i / (hz / 2)) % 4
      advance(game, { left: phase === 1, right: phase === 3 }, 1 / hz)
    }
    return { x: game.x, dist: game.dist, crashed: game.crashed, rocks: game.rocks }
  }
  assert.deepEqual(play(60), play(120))
})

test('a long stall does not carry the rocket through a rock', () => {
  const game = newGame(3)
  advance(game, {}, 30)
  assert.ok(game.time <= 0.05 + STEP)
})

test('after a crash A* finds a route that keeps clear of every rock', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const game = newGame(seed)
    while (!game.crashed) advance(game, {}, 1 / 60)
    const route = findRoute(game)
    assert.ok(route.length, `seed ${seed}`)
    assert.ok(route[0].y > H - 8 && route.at(-1).y < 4, 'from the bottom edge to the top')
    for (const p of route) {
      assert.ok(p.x > 0 && p.x < W)
      assert.ok(game.rocks.every((o) => Math.hypot(o.x - p.x, HOME - (o.d - game.dist) - p.y) >= o.r + CLEARANCE))
    }
  }
})

test('the font has every letter the game says', () => {
  for (const words of Object.values(TEXT)) {
    const said = Object.entries(words).filter(([k]) => k !== 'label').flatMap(([, v]) => v).join('')
    for (const char of said) assert.ok(hasGlyph(char), char)
  }
})
