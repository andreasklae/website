// The computer's screen, and the website on it.
//
// The page on the screen is the real page: the same element the visitor was
// reading, moved with a CSS matrix so that it lies exactly where the screen is.
// Nothing is copied or loaded twice. Under it lies the computer's desktop, in
// the same way (lib/computer.js). The canvas is on top of both and leaves a hole
// where the glass is, so the lamp and the furniture can still pass in front, and
// the glass is drawn over them.
//
// All of it is arithmetic in one place, because the two pictures are made by
// different engines and only look like one if they agree to the pixel.

import { MathUtils, Matrix4, Vector3 } from 'three'
import { DESKTOP, TASKBAR } from '../../os/lib/screen.js'

/** The picture on the glass, in scene units: about 30 cm across, four by three. */
export const SCREEN = { w: 1.6, h: 1.2, radius: 0.06 }

/** The dark glass round the picture: how much of it shows, and how much more there is behind the casing. */
export const RIM = { seen: 0.012, behind: 0.02 }

/** The browser window on the desktop, in the desktop's pixels: its frame, its title bar, and the desktop left round it. */
const FRAME = 3
const TITLE = 22
const MARGIN = 24

/**
 * Where on the desktop the website is: of the same proportions as the visitor's
 * own window, as large as it can be above the bar.
 */
export function browserPage(aspect) {
  const floor = DESKTOP.h - TASKBAR
  const w = Math.min(DESKTOP.w - (MARGIN + FRAME) * 2, (floor - TITLE - (MARGIN + FRAME) * 2) * aspect)
  const h = w / aspect
  return { x: (DESKTOP.w - w) / 2, y: (floor - h + TITLE) / 2, w, h }
}

/** The whole of that window. */
export function browserFrame(aspect) {
  const { x, y, w, h } = browserPage(aspect)
  return { x: x - FRAME, y: y - FRAME - TITLE, w: w + FRAME * 2, h: h + FRAME * 2 + TITLE }
}

/** A part of the desktop, as a part of the glass: from its middle, `y` up, in scene units. */
export function onGlass({ x, y, w, h }) {
  const u = SCREEN.w / DESKTOP.w
  return { w: w * u, h: h * u, x: (x + w / 2 - DESKTOP.w / 2) * u, y: (DESKTOP.h / 2 - y - h / 2) * u }
}

/** Where on the glass the website is, before the browser is put away. */
export const windowRect = (aspect) => onGlass(browserPage(aspect))

/** The glass's own space to the room's. The screen looks along its +z. */
export function screenMatrix({ position, yaw = 0, tilt = 0 }) {
  return new Matrix4()
    .makeTranslation(...position)
    .multiply(new Matrix4().makeRotationY(yaw))
    .multiply(new Matrix4().makeRotationX(-tilt))
}

/**
 * Standing so that the page fills the frame from edge to edge. `gutter` is what
 * a scrollbar takes off the page's right, as a share of the page's height: the
 * page has to stay against the left edge, not be centred in what is left.
 */
export function facingPose(matrix, rect, fov, gutter = 0) {
  const distance = rect.h / 2 / Math.tan(MathUtils.degToRad(fov) / 2)
  const x = rect.x + (gutter * rect.h) / 2
  return {
    position: new Vector3(x, rect.y, distance).applyMatrix4(matrix),
    look: new Vector3(x, rect.y, 0).applyMatrix4(matrix),
  }
}

/**
 * Part of the way from `near` to `far`, both { position, look }.
 *
 * The distance grows by a constant proportion rather than a constant amount,
 * so the screen shrinks at an even rate. Moving at an even speed instead, the
 * first tenth of a second would do most of the shrinking.
 */
export function between(near, far, s, out) {
  const a = near.position.distanceTo(near.look)
  const b = far.position.distanceTo(near.look)
  const k = Math.abs(b - a) < 1e-6 ? s : (a * (b / a) ** s - a) / (b - a)
  out.position.lerpVectors(near.position, far.position, k)
  out.look.lerpVectors(near.look, far.look, k)
  return out
}

const m = new Matrix4()
const view = new Matrix4()

/**
 * The matrix3d() that lays a page of `page` pixels on the glass, as `camera`
 * sees it in a viewport of `size` pixels. Null when it is behind the camera.
 */
export function pageMatrix(camera, matrix, rect, size, page) {
  const { width, height } = size
  // Page pixels to the glass: down is positive on a page.
  m.set(
    rect.w / page.width, 0, 0, rect.x - rect.w / 2,
    0, -rect.h / page.height, 0, rect.y + rect.h / 2,
    0, 0, 1, 0,
    0, 0, 0, 1
  )
  view.copy(camera.matrixWorld).invert()
  m.premultiply(matrix).premultiply(view).premultiply(camera.projectionMatrix)
  const e = m.elements
  if (e[15] <= 0) return null
  // Clip space to pixels, keeping w: the browser does the perspective divide.
  const col = (i) => {
    const w = e[i + 3]
    return [((e[i] + w) / 2) * width, ((w - e[i + 1]) / 2) * height, 0, w]
  }
  const out = [...col(0), ...col(4), 0, 0, 1, 0, ...col(12)]
  return out.map((v, i) => (i >= 8 && i < 12 ? v : v / e[15]))
}

export const toCss = (a) => `matrix3d(${a.map((v) => +v.toFixed(9)).join(',')})`
