// The parts of a hardback, each built once and shared by every album.
// All in the reader's frame: see lib/bookShape.js.

import { BoxGeometry, BufferGeometry, Float32BufferAttribute, PlaneGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PAGE_HEIGHT, PAGE_WIDTH } from './dimensions.js'
import { JOINT, SPINE_BULGE, SQUARE } from './bookShape.js'

const TALL = PAGE_HEIGHT + SQUARE * 2
const WIDE = PAGE_WIDTH + SQUARE

/** Cloth is laid on at one scale whatever it covers, or the weave gives it away. */
const CLOTH_TILE = 0.62

const cache = new Map()

/**
 * A board: rounded at its edges, starting a joint's width from the spine, with
 * the thinner strip of cloth it hinges on. Groups: 0 the cover, 1 bare cloth.
 *
 * `facing` is +1 for the front board, whose outside looks up out of the book,
 * and -1 for the back. z = 0 is its INSIDE face, against the leaves.
 */
export function boardGeometry(thickness, facing) {
  const key = `${thickness.toFixed(4)}:${facing}`
  if (cache.has(key)) return cache.get(key)

  const board = new RoundedBoxGeometry(WIDE - JOINT, TALL, thickness, 2, Math.min(0.009, thickness * 0.4))
  board.translate((WIDE + JOINT) / 2, 0, (facing * thickness) / 2)
  const joint = new BoxGeometry(JOINT + 0.02, TALL - 0.006, thickness * 0.45).toNonIndexed()
  joint.translate(JOINT / 2, 0, facing * thickness * 0.24)

  // mergeGeometries wants matching attributes and leaves the groups to us.
  const face = board.attributes.position.count / 6
  const total = board.attributes.position.count
  const merged = mergeGeometries([board, joint])
  const at = merged.attributes.position
  const uv = merged.attributes.uv
  const cover = facing > 0 ? 4 : -1 // BoxGeometry's +z side
  for (let i = 0; i < at.count; i++) {
    const side = i < total ? Math.floor(i / face) : -2
    if (side === cover) uv.setXY(i, at.getX(i) / WIDE, at.getY(i) / TALL + 0.5)
    else uv.setXY(i, (at.getX(i) + at.getZ(i)) / CLOTH_TILE, at.getY(i) / CLOTH_TILE)
  }
  merged.clearGroups()
  if (cover < 0) merged.addGroup(0, at.count, 1)
  else {
    merged.addGroup(face * cover, face, 0)
    merged.addGroup(0, face * cover, 1)
    merged.addGroup(face * (cover + 1), at.count - face * (cover + 1), 1)
  }
  cache.set(key, merged)
  return merged
}

/**
 * The spine: rounded over the back of the block, a unit deep so it can be
 * scaled to any album. Hinged at z = 0, the back board. Groups as a board's.
 */
export const spineGeometry = (() => {
  const steps = 16
  const position = []
  const uv = []
  const index = []
  const bulge = (t) => -SPINE_BULGE * Math.pow(1 - Math.pow(Math.abs(t * 2 - 1), 2.6), 0.55) - 0.001

  for (let i = 0; i <= steps; i++) {
    // Closer together at the shoulders, where the curve is.
    const t = 0.5 - 0.5 * Math.cos((i / steps) * Math.PI)
    for (const y of [-0.5, 0.5]) {
      position.push(bulge(t), y * TALL, t)
      uv.push(t, y + 0.5)
    }
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const outside = index.length

  // Head and tail.
  for (const y of [-0.5, 0.5]) {
    const base = position.length / 3
    position.push(0.012, y * TALL, 0.5)
    uv.push(0, 0)
    for (let i = 0; i <= steps; i++) {
      position.push(position[i * 6], y * TALL, position[i * 6 + 2])
      uv.push(position[i * 6] / CLOTH_TILE, position[i * 6 + 2] / CLOTH_TILE)
    }
    for (let i = 0; i < steps; i++) {
      if (y > 0) index.push(base, base + 1 + i, base + 2 + i)
      else index.push(base, base + 2 + i, base + 1 + i)
    }
  }

  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  g.addGroup(0, outside, 0)
  g.addGroup(outside, index.length - outside, 1)
  return g
})()

/** A solid run of leaves, a unit deep, hinged on x = 0. */
export const blockGeometry = (() => {
  const g = new BoxGeometry(1, 1, 1)
  g.translate(0.5, 0, 0)
  g.scale(PAGE_WIDTH, PAGE_HEIGHT, 1)
  g.clearGroups()
  return g
})()

/** The page pasted inside a board, and the area the pointer is tested against. */
export const pageGeometry = (() => {
  const g = new PlaneGeometry(PAGE_WIDTH, PAGE_HEIGHT)
  g.translate(PAGE_WIDTH / 2, 0, 0)
  return g
})()

/** The folds the leaves are sewn through, a unit deep, running back from z = 0. */
export const gutterGeometry = (() => {
  const g = new BoxGeometry(0.034, PAGE_HEIGHT - 0.004, 1)
  g.translate(0, 0, -0.5)
  g.clearGroups()
  return g
})()
