// What is on the computer's screen, and where the website is on it.
//
// Two elements lie under the canvas, each with a matrix of its own: the desktop,
// over the whole glass, and on top of it the website, where the desktop has a
// browser window for it. Plain DOM rather than React state, because both change
// with the camera. The website is measured by the desktop's own pixels.

import { DESKTOP } from '../../os/lib/screen.js'
import { shrink, taskRect } from '../../os/lib/shrink.js'
import { browserFrame, browserPage, onGlass } from './screen.js'

const computer = {
  el: null, frame: null, task: null, css: '', key: '',
  /** How far the browser window has gone down into the bar: 0 is up, 1 is away. */
  away: 1,
}
export default computer

/** How much of the website is to be seen in its window: it has faded before it is squeezed. */
export const pageShown = () => Math.max(0, 1 - computer.away / 0.45)

/**
 * Lays the desktop on the glass. `lay(rect, page)` gives the matrix for that much
 * of the glass. Returns the matrix for the website, or null when it is put away.
 */
export function layComputer(lay, aspect, website, moving) {
  const { el, frame, task, away } = computer
  if (!el) return null
  const css = lay(onGlass({ x: 0, y: 0, ...DESKTOP }), { width: DESKTOP.w, height: DESKTOP.h }) ?? 'scale(0)'
  if (css !== computer.css) { computer.css = css; el.style.transform = css }
  const hint = moving ? 'transform' : 'auto'
  if (el.style.willChange !== hint) el.style.willChange = hint

  const gone = away >= 1
  const key = `${aspect}:${away}`
  if (!frame || !task) return null
  const f = browserFrame(aspect)
  const to = gone ? null : shrink(f, taskRect(task), away)
  if (key !== computer.key) {
    computer.key = key
    frame.style.visibility = gone ? 'hidden' : 'inherit'
    if (to) {
      // Given its size rather than scaled, so that its icon and name are never squeezed.
      Object.assign(frame.style, {
        left: `${f.x + to.x}px`, top: `${f.y + to.y}px`, width: `${f.w * to.sx}px`, height: `${f.h * to.sy}px`,
      })
      frame.classList.toggle('is-small', away > 0.5)
    }
  }
  if (gone) return null
  const p = browserPage(aspect)
  // The page fills what is inside the window's edges, which do not get smaller with it.
  return lay(onGlass({
    x: p.x + to.x, y: p.y + to.y,
    w: Math.max(1, p.w - f.w * (1 - to.sx)), h: Math.max(1, p.h - f.h * (1 - to.sy)),
  }), website)
}
