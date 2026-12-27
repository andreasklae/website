import { drawHud, textsIn } from './hud.js'
import { newInk } from './ink.js'
import { distance, moving, newGame, NO_KEYS, pass, startGame } from './rules.js'
import { HIGH, newView, WIDE } from './view.js'

const BEST = 'klabos-drive'
const STEERING = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
}

// Storage may be shut off altogether, and then the best is only kept while the window is open.
const readBest = () => { try { return Number(localStorage.getItem(BEST)) || 0 } catch { return 0 } }
const keepBest = (m) => { try { localStorage.setItem(BEST, String(Math.round(m))) } catch { /* not kept */ } }

/**
 * The game with its screen and its keys. Frames are asked for only while something moves:
 * on the title, in a pause and at the end there is one picture, and nothing runs.
 */
export function newCabinet(canvas) {
  const context = canvas.getContext('2d', { alpha: false })
  const picture = new ImageData(WIDE, HIGH)
  const ink = newInk(WIDE, HIGH, new Uint32Array(picture.data.buffer))
  const view = newView()
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
  let g = newGame()
  let keys = { ...NO_KEYS }
  let [active, paused, language] = [false, false, 'en']
  let best = readBest()
  let record = false
  let [request, last] = [0, 0]

  const draw = () => {
    const calm = quiet.matches
    view(ink, g, { calm, texts: textsIn(language) })
    drawHud(ink, g, { language, best, record, paused, calm })
    context.putImageData(picture, 0, 0)
  }
  const frame = (now) => {
    request = 0
    pass(g, keys, (now - last) / 1000)
    last = now
    if (g.mode === 'over' && distance(g) > best) {
      best = distance(g)
      record = true
      keepBest(best)
    }
    draw()
    run()
  }
  const run = () => {
    if (!request && active && !paused && moving(g)) request = requestAnimationFrame(frame)
  }
  const stop = () => {
    cancelAnimationFrame(request)
    request = 0
    keys = { ...NO_KEYS }
  }
  const pause = () => {
    stop()
    if (moving(g)) paused = true
    draw()
  }
  /** Start, start again, or drive on. */
  const go = () => {
    if (!active) return
    if (paused) paused = false
    else if (!moving(g)) { g = startGame(g.route); record = false } else return
    last = performance.now()
    run()
  }

  const down = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const way = STEERING[e.code]
    const start = e.key === 'Enter' || e.key === ' '
    // Enter on some other button in the window or the bar is for that button.
    if (start && e.target.closest?.('button, a, input')) return
    if (way || start) e.preventDefault()
    if (way) keys[way] = true
    if (e.repeat) return
    if (paused ? way || start || e.key.length === 1 : start) go()
    else if ((e.key === 'Escape' || e.code === 'KeyP') && moving(g)) pause()
  }
  const up = (e) => { const way = STEERING[e.code]; if (way) keys[way] = false }
  const blur = () => { keys = { ...NO_KEYS } }
  const hide = () => { if (document.hidden && moving(g) && !paused) pause() }
  const listen = (on) => {
    const each = on ? 'addEventListener' : 'removeEventListener'
    window[each]('keydown', down)
    window[each]('keyup', up)
    window[each]('blur', blur)
    document[each]('visibilitychange', hide)
  }

  return {
    go,
    /** Which language to write in, and whether this is the window in use. Leaving it pauses the game. */
    set(to) {
      language = to.language
      if (to.active !== active) {
        active = to.active
        listen(active)
      }
      if (active) { draw(); run() } else pause()
    },
    close() {
      stop()
      if (active) listen(false)
      active = false
    },
    /** For looking at a place without driving there. Only handed out while developing. */
    tools: {
      game: () => g,
      jump(metres) {
        g.route.reach(Math.ceil(metres / 4) + 1600)
        g.z = g.start + metres
        g.gate = g.route.gates.findIndex((a) => a.at > g.z)
        g.nextCar = g.route.traffic.findIndex((c) => c.at > g.z)
        g.nextMoose = g.route.moose.findIndex((m) => m.at > g.z)
        g.cars = []
        g.moose = []
        g.clock = 90
        draw()
      },
    },
  }
}
