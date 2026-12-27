// How the tapestry goes round the room.
//
// It runs floor to ceiling, and it repeats: the drawing's right edge carries
// on into its left, so the wall has no edge to hide however far back a tall
// phone pushes the camera. It turns the corners too, the way paper does.

import { BufferAttribute, BufferGeometry } from 'three'
import { HEIGHT, WIDTH } from './verdure/brush.js'
import { CEILING_HEIGHT, CEILING_Y, FLOOR_Y, PANEL_Z, ROOM_DEPTH, WALL_Z } from './room.js'

/** How wide one repeat of the drawing is, in the room. It is never stretched. */
export const REPEAT = (CEILING_HEIGHT * WIDTH) / HEIGHT

/**
 * Where a repeat starts, from the middle of the bookcase. This is what decides
 * which part of the scene is seen beside the case and which is behind it.
 */
export const START_X = -2.5 - REPEAT / 2

/** Wide enough that both side walls are out of the shelf's way. */
export const roomWidth = (interiorW) => Math.max(interiorW + 16, REPEAT + 6)

/** How far along the drawing a point on the back wall is, in repeats. */
export const alongWall = (x, midX) => (x - midX - START_X) / REPEAT

/** The three walls that are papered, as one strip: left, back, right. */
export function papering(midX, width) {
  const inset = PANEL_Z - WALL_Z
  const left = midX - width / 2 + inset, right = midX + width / 2 - inset
  const front = PANEL_Z + ROOM_DEPTH
  const u0 = alongWall(left, midX), u1 = alongWall(right, midX), deep = ROOM_DEPTH / REPEAT
  const position = [], normal = [], uv = [], index = []
  const wall = ([ax, az, au], [bx, bz, bu], n) => {
    const o = position.length / 3
    for (const [x, z, u] of [[ax, az, au], [bx, bz, bu]]) {
      position.push(x, FLOOR_Y, z, x, CEILING_Y, z)
      normal.push(...n, ...n)
      uv.push(u, 0, u, 1)
    }
    index.push(o, o + 2, o + 1, o + 1, o + 2, o + 3)
  }
  wall([left, front, u0 - deep], [left, PANEL_Z, u0], [1, 0, 0])
  wall([left, PANEL_Z, u0], [right, PANEL_Z, u1], [0, 0, 1])
  wall([right, PANEL_Z, u1], [right, front, u1 + deep], [-1, 0, 0])
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  return g
}
