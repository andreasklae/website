import { useEffect, useRef } from 'react'
import { H, MAX_STEP, W, createGame, setAim, step } from './rules.js'
import { createLayers, draw } from './draw.js'
import { WORDS } from './words.js'

const BEST = 'klabos-ducks'
/** Time the score stays up before a click counts, so the last burst does not skip it. */
const HOLD = 900
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'fire', Enter: 'start' }

const loadBest = () => {
  try { return Number(localStorage.getItem(BEST)) || 0 } catch { return 0 }
}
const saveBest = (n) => {
  try { localStorage.setItem(BEST, String(n)) } catch { /* private browsing: kept for this visit only */ }
}

const newSeed = () => (Math.random() * 2 ** 31) | 0

/** Everything that lives between renders: one per mounted window. */
function createEngine(canvas) {
  const ctx = canvas.getContext('2d')
  const layers = createLayers()
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const held = new Set()
  let game = createGame(newSeed())
  let screen = 'title'
  let best = loadBest()
  let record = false
  let language = 'en'
  let trigger = null
  let active = false
  let wasActive = false
  let frame = 0
  let before = null
  let endedAt = 0

  const paint = () => {
    draw(ctx, layers, game, { screen, language, best, record, calm: calm?.matches })
    canvas.style.cursor = screen === 'playing' ? 'none' : 'default'
  }
  const release = () => { held.clear(); trigger = null }
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }
  const loop = (now) => {
    const dt = before === null ? 0 : Math.min(MAX_STEP, (now - before) / 1000)
    before = now
    step(game, dt, {
      fire: trigger !== null || held.has('fire'),
      dx: held.has('right') - held.has('left'),
      dy: held.has('down') - held.has('up'),
    })
    if (game.over) {
      screen = 'over'
      record = game.score > best
      if (record) saveBest((best = game.score))
      endedAt = performance.now()
      release()
    }
    paint()
    frame = screen === 'playing' ? requestAnimationFrame(loop) : 0
  }
  const run = () => {
    screen = 'playing'
    before = null
    paint()
    if (!frame) frame = requestAnimationFrame(loop)
  }
  const pause = () => {
    release()
    if (screen !== 'playing') return
    stop()
    screen = 'paused'
    paint()
  }
  const start = () => {
    if (screen === 'over' && performance.now() - endedAt < HOLD) return
    if (screen !== 'paused') {
      const { x, y } = game.aim
      game = createGame(newSeed())
      setAim(game, x, y)
    }
    release()
    run()
  }

  // The canvas is letterboxed and the desktop scaled, so work in fractions of its box.
  const aimAt = (e) => {
    const r = canvas.getBoundingClientRect()
    const k = Math.min(r.width / W, r.height / H)
    if (!k) return
    setAim(game, (e.clientX - r.left - (r.width - W * k) / 2) / k, (e.clientY - r.top - (r.height - H * k) / 2) / k)
  }
  const down = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    if (screen === 'paused') { start(); return }
    // The press that fetched the window forward is not a shot.
    if (!wasActive) return
    aimAt(e)
    if (screen !== 'playing') { start(); return }
    canvas.setPointerCapture(e.pointerId)
    trigger = e.pointerId
  }
  const moveTo = (e) => {
    if (screen !== 'playing') return
    aimAt(e)
    // A second button let go elsewhere must not leave the gun firing.
    if (trigger === e.pointerId && !(e.buttons & 1)) trigger = null
  }
  const up = (e) => { if (e.pointerId === trigger) trigger = null }

  const keydown = (e) => {
    const key = KEYS[e.key]
    if (!key || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    if (screen === 'playing') held.add(key)
    else if (key === 'start' && !e.repeat) start()
  }
  const keyup = (e) => { held.delete(KEYS[e.key]) }
  // Runs before the desktop hears of the press and brings the window forward.
  const remember = () => { wasActive = active }

  const events = [['pointerdown', down], ['pointermove', moveTo], ['pointerup', up], ['pointercancel', up], ['lostpointercapture', up]]
  events.forEach(([name, f]) => canvas.addEventListener(name, f))
  window.addEventListener('pointerdown', remember, true)
  window.addEventListener('blur', release)

  return {
    setLanguage(next) {
      language = next
      canvas.setAttribute('aria-label', (WORDS[next] ?? WORDS.en).title)
      paint()
    },
    setActive(next) {
      active = next
      if (next) {
        window.addEventListener('keydown', keydown)
        window.addEventListener('keyup', keyup)
      } else {
        window.removeEventListener('keydown', keydown)
        window.removeEventListener('keyup', keyup)
        pause()
      }
    },
    destroy() {
      stop()
      events.forEach(([name, f]) => canvas.removeEventListener(name, f))
      window.removeEventListener('pointerdown', remember, true)
      window.removeEventListener('blur', release)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
    },
  }
}

export default function Ducks({ active, language }) {
  const canvas = useRef(null)
  const engine = useRef(null)

  useEffect(() => {
    engine.current = createEngine(canvas.current)
    return () => engine.current.destroy()
  }, [])
  useEffect(() => { engine.current.setLanguage(language) }, [language])
  useEffect(() => { engine.current.setActive(active) }, [active])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#000' }}>
      <canvas
        ref={canvas} width={W} height={H} tabIndex={0}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'pixelated', touchAction: 'none', outline: 'none' }}
      />
    </div>
  )
}
