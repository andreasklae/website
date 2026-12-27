// Holds the game between React's renders, and asks for frames only while something moves.

import { advance, newGame, scoreOf, LONGEST } from './game.js'
import { findRoute } from './route.js'
import { draw, prepare } from './draw.js'

const BEST = 'klabos-rocket'
/** How long the ending moves for; after it the picture is still. */
const ENDING = 1.6
/** A key still being mashed at the crash must not skip past it. */
const BREATH = 0.7

export const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right',
  Space: 'go', Enter: 'go', NumpadEnter: 'go',
}

const readBest = () => { try { return Number(localStorage.getItem(BEST)) || 0 } catch { return 0 } }
const saveBest = (n) => { try { localStorage.setItem(BEST, String(n)) } catch { /* private window */ } }

export function createRunner(canvas) {
  const ctx = canvas.getContext('2d')
  const held = new Map()
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const view = { phase: 'ready', game: newGame(), best: readBest(), record: false, route: [], age: 0, language: 'en', calm: calm.matches }
  let active = false
  let frame = 0
  let last = null
  prepare()

  const paint = () => { view.calm = calm.matches; draw(ctx, view) }
  const moving = () => active && (view.phase === 'playing' || (view.phase === 'over' && view.age < ENDING))
  const stop = () => { cancelAnimationFrame(frame); frame = 0 }
  const run = () => {
    if (frame || !moving()) return
    last = null
    frame = requestAnimationFrame(tick)
  }

  function crash() {
    const score = scoreOf(view.game)
    view.phase = 'over'
    view.age = 0
    view.record = score > view.best
    if (view.record) { view.best = score; saveBest(score) }
    view.route = findRoute(view.game)
  }

  function tick(now) {
    frame = 0
    const seconds = last === null ? 0 : Math.min(LONGEST, (now - last) / 1000)
    last = now
    if (view.phase === 'playing') {
      const down = new Set(held.values())
      advance(view.game, { left: down.has('left'), right: down.has('right'), up: down.has('up'), down: down.has('down') }, seconds)
      if (view.game.crashed) crash()
    } else {
      view.age += seconds
    }
    paint()
    if (moving()) frame = requestAnimationFrame(tick)
  }

  /** `go` is space, Enter or a click; anything else is a steering key. */
  function press(what) {
    if (!active) return
    if (view.phase === 'paused') view.phase = 'playing'
    else if (what !== 'go') return
    else if (view.phase === 'ready' || (view.phase === 'over' && view.age >= BREATH)) {
      view.game = newGame((Math.random() * 2 ** 31) | 0)
      view.phase = 'playing'
    } else return
    stop()
    paint()
    run()
  }

  function pause() {
    held.clear()
    if (view.phase === 'playing') view.phase = 'paused'
    // Left in the middle of the ending, it is found finished.
    if (view.phase === 'over') view.age = ENDING
    stop()
    paint()
  }

  return {
    press,
    pause,
    keyDown: (code, repeat) => { held.set(code, KEYS[code]); if (!repeat) press(KEYS[code]) },
    keyUp: (code) => held.delete(code),
    release: () => held.clear(),
    setActive: (now) => { active = now; if (now) { paint(); run() } else pause() },
    setLanguage: (language) => { view.language = language; paint() },
    destroy: () => { active = false; stop() },
  }
}
