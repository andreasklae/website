// How a bound album is put together, and how a leaf of it turns.
//
// Plain maths in a plain module: the scene, the vertex shader (which restates
// `tangentAt` in GLSL, see lib/leafMaterial.js) and the tests all follow it.
//
// The frame everything here is written in is the READER's: the hinge is the
// line x = 0, an unturned leaf lies along +x, a turned one along -x, and +z
// comes out of the page.

import { LEAF_FRACTION, depthFor, pageDepthFor } from './albumDepth.js'

/** How far the boards stand out past the leaves: the "squares" of a binding. */
export const SQUARE = 0.022

/** Where a board starts, leaving the joint it hinges on beside the spine. */
export const JOINT = 0.034

/** How far the rounded spine swells past the hinge. */
export const SPINE_BULGE = 0.036

/** Every leaf rests at this tilt when the book is open, so it is never quite flat. */
export const FAN = (1.4 * Math.PI) / 180

/** Seconds one leaf takes to go over, and the whole block to be shut. */
export const TURN_SECONDS = 1.05
export const CLOSE_SECONDS = 0.95

/**
 * How much earlier the free edge sets off than the bound one, as a share of
 * the turn. This is the whole of the curl: a hand lifts a page by its edge, so
 * the edge leads and the rest follows. Boards do not bend, so they have none.
 */
export const LEAD = 0.3

export const leafThickness = (pageDepth) => pageDepth * LEAF_FRACTION
export const boardThickness = (pageDepth) => Math.max(0.024, leafThickness(pageDepth))

/** Outside to outside, boards and all. What an album takes up on the shelf. */
export function bookThickness(id, sheetCount) {
  const depth = depthFor(id)
  const pageDepth = pageDepthFor(sheetCount, depth)
  return depth + 2 * (boardThickness(pageDepth) - leafThickness(pageDepth))
}

export const ease = (t) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

/**
 * Direction the leaf runs in at `s` (0 hinge, 1 free edge), `turn` of the way
 * through its turn: 0 lies to the right, PI to the left.
 *
 * It never leaves that range, which is what makes the turn safe: height above
 * the page is the integral of its sine, so no part of a leaf can ever pass
 * through the pages on either side, whatever the curl.
 */
export const tangentAt = (s, turn, { lead = 0, fan = 0 } = {}) =>
  fan + (Math.PI - 2 * fan) * ease(turn * (1 + lead) - lead * (1 - s))

/** Where leaf `n` sits in the pile, along its own normal. */
export const pileOffset = (n, turned, pageDepth) => (turned - n) * pageDepth

/** Moves an object whose own frame starts at the hinge to its place in the pile. */
export function seat(object, angle, offset) {
  object.position.x = -Math.sin(angle) * offset
  object.position.z = Math.cos(angle) * offset
}

/**
 * The spine is held by both boards, so it runs from the back edge of one to the
 * back edge of the other wherever they are. It has no swing of its own: given
 * one, it slides out to the left from behind a cover that is still opening.
 *
 * `frontAngle` is how far over the front board is, `turned` how many leaves are.
 */
export function spinePose(frontAngle, turned, leaves, pageDepth) {
  const past = boardThickness(pageDepth) - leafThickness(pageDepth) / 2
  const front = pileOffset(0, turned, pageDepth) + past
  const z = pileOffset(leaves - 1, turned, pageDepth) - past
  const dx = -Math.sin(frontAngle) * front
  const dz = Math.cos(frontAngle) * front - z
  return { z, angle: Math.atan2(dx, dz), length: Math.max(0.001, Math.hypot(dx, dz)) }
}

/** Which leaves are real, bending meshes; the rest are drawn as solid blocks. */
export function liveRange(page, sheetCount) {
  return [Math.max(1, page - 2), Math.min(sheetCount - 2, page + 1)]
}
