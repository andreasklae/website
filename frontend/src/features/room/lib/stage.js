// The element that holds the whole website, and what is done to it.
//
// Flat, nothing: it is an ordinary page. In the room it is taken out of the
// flow at the size of the window, scrolled to where the reader was, and given
// a matrix each frame. Plain DOM rather than React state, because it changes
// with the camera and has to change in the same frame as the canvas does.

const stage = { el: null, flow: null, spacer: null, pinned: false, width: 0, height: 0, css: '' }
export default stage

/** The proportions of the page as the visitor sees it. */
export const pageAspect = () => (stage.pinned
  ? stage.width / stage.height
  : document.documentElement.clientWidth / window.innerHeight)

export function pin() {
  const { el, flow, spacer } = stage
  if (stage.pinned || !el) return
  const y = window.scrollY
  // The page's own width: a scrollbar that takes up room is not part of it.
  stage.width = document.documentElement.clientWidth
  stage.height = window.innerHeight
  // Holds the document at its length, so the browser keeps the scroll position
  // and there is nothing to put back afterwards.
  spacer.style.height = `${document.documentElement.scrollHeight}px`
  flow.style.marginTop = `${-y}px`
  Object.assign(el.style, {
    position: 'fixed', top: 0, left: 0, width: `${stage.width}px`, height: `${stage.height}px`,
    // Over the computer's desktop, which it has a window on.
    zIndex: 2, minHeight: 0, overflow: 'clip', transformOrigin: '0 0', backfaceVisibility: 'hidden',
    transform: 'translateZ(0)', willChange: 'transform',
  })
  el.inert = true
  document.documentElement.classList.add('in-room')
  stage.pinned = true
  stage.css = ''
}

export function unpin() {
  const { el, flow, spacer } = stage
  if (!stage.pinned || !el) return
  el.removeAttribute('style')
  flow.removeAttribute('style')
  spacer.style.height = '0px'
  el.inert = false
  document.documentElement.classList.remove('in-room')
  stage.pinned = false
}

/** Lays the page where `css` says, so much of it `shown`, or takes it out of sight when null. */
export function place(css, moving, shown = 1) {
  const { el } = stage
  if (!stage.pinned || !el) return
  if (stage.css !== css) {
    stage.css = css
    el.style.visibility = css ? 'visible' : 'hidden'
    if (css) el.style.transform = css
  }
  if (el.style.opacity !== `${shown}`) el.style.opacity = shown
  // Promoted while it moves, so the browser does not redraw every letter at
  // every size on the way; let go at rest, so that it draws them sharply.
  const hint = moving ? 'transform' : 'auto'
  if (el.style.willChange !== hint) el.style.willChange = hint
}

export function resize() {
  if (!stage.pinned) return
  stage.width = document.documentElement.clientWidth
  stage.height = window.innerHeight
  stage.el.style.width = `${stage.width}px`
  stage.el.style.height = `${stage.height}px`
  stage.css = ''
}
