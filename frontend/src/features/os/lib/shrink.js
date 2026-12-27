/** How long a window takes down to its button in the bar, or up again. */
export const SHRINK_MS = 180

/**
 * What to do to a window at `frame` to have it a share `k` of the way to `task`,
 * its button in the bar. Both are { x, y, w, h }, and it grows from its top left corner.
 */
export const shrink = (frame, task, k) => ({
  x: (task.x - frame.x) * k,
  y: (task.y - frame.y) * k,
  sx: 1 + (task.w / frame.w - 1) * k,
  sy: 1 + (task.h / frame.h - 1) * k,
})

export const shrinkCss = ({ x, y, sx, sy }) => `translate(${x}px, ${y}px) scale(${sx}, ${sy})`

/** Where a button in the bar is on the desktop, however the desktop itself is shown. */
export const taskRect = (button) => ({
  x: button.offsetLeft,
  y: button.offsetParent.offsetTop + button.offsetTop,
  w: button.offsetWidth,
  h: button.offsetHeight,
})
