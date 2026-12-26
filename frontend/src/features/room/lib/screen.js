// The computer's screen, and the website on it.
//
// The page on the screen is the real page: the same element the visitor was
// reading, moved with a CSS matrix so that it lies exactly where the screen is.
// Nothing is copied or loaded twice. The canvas is on top of it and leaves a
// hole where the browser window is, so the lamp and the furniture can still
// pass in front of it, and the glass is drawn over it.
//
// All of it is arithmetic in one place, because the two pictures are made by
// different engines and only look like one if they agree to the pixel.

import { MathUtils, Matrix4, Vector3 } from 'three'

/** The glass, in scene units: about 30 cm across, four by three. */
export const SCREEN = { w: 1.6, h: 1.2, radius: 0.07 }

/** The window's title bar, and how much of the desktop shows round it. */
const TITLE_BAR = 0.062
const MARGIN = { x: 0.075, y: 0.07 }

/**
 * Where on the glass the page is: a window of the same proportions as the
 * visitor's own, as large as it can be. `y` is up, from the middle.
 */
export function windowRect(aspect) {
  const maxW = SCREEN.w - MARGIN.x * 2
  const maxH = SCREEN.h - MARGIN.y * 2 - TITLE_BAR
  const w = Math.min(maxW, maxH * aspect)
  const h = w / aspect
  return { w, h, x: 0, y: -TITLE_BAR / 2, bar: TITLE_BAR }
}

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
