// The bookcase, as a joiner would list it: every board its own piece of wood,
// with its edges eased, its grain along its length, and its own part of the
// tree. All of it is then one mesh.

import { BoxGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Assembly } from './assemble.js'
import { seeded } from './material.js'
import {
  BOARD, CASE_BACK_Z, CASE_FRONT_Z, CASE_TOP_Y, FLOOR_Y, WALL_Z, shelfBoards,
} from './room.js'

/** Metres of timber, in scene units, that one tile of the wood texture covers. */
const TILE = [5.2, 2.6]

/**
 * Lays the wood on by the size of the board rather than stretching one picture
 * over every face, with the grain along `along` ('x', 'y' or 'z').
 *
 * It also takes the stain off the edges. Those are where a piece of furniture
 * is knocked and handled, and they go pale long before its faces do. `stain`
 * is how this board took the colour to begin with.
 */
const WORN = [1.62, 1.55, 1.42]
export const grain = (along, offset, stain = [1, 1, 1]) => (g) => {
  const p = g.attributes.position
  const n = g.attributes.normal
  const uv = g.attributes.uv
  const colour = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i))
    const ny = Math.abs(n.getY(i))
    const nz = Math.abs(n.getZ(i))
    let u
    let v
    if (along === 'z') {
      u = nz > ny && nz > nx ? p.getX(i) : p.getZ(i)
      v = ny >= nx ? p.getX(i) : p.getY(i)
    } else if (along === 'x') {
      u = nx > ny && nx > nz ? p.getZ(i) : p.getX(i)
      v = ny >= nz ? p.getZ(i) : p.getY(i)
    } else {
      u = ny > nx && ny > nz ? p.getZ(i) : p.getY(i)
      v = nx >= nz ? p.getZ(i) : p.getX(i)
    }
    uv.setXY(i, u / TILE[0] + offset[0], v / TILE[1] + offset[1])
    // Rounded over, so facing two ways at once: an edge.
    const edge = Math.min(1, (1 - Math.max(nx, ny, nz)) * 4.5)
    for (let k = 0; k < 3; k++) colour[i * 3 + k] = stain[k] * (1 + (WORN[k] - 1) * edge)
  }
  g.setAttribute('color', new Float32BufferAttribute(colour, 3))
}

export function bookcase(left, right) {
  const rnd = seeded(41)
  const build = new Assembly()
  const width = right - left
  const midX = (left + right) / 2
  const depth = CASE_FRONT_Z - CASE_BACK_Z
  const midZ = (CASE_FRONT_Z + CASE_BACK_Z) / 2
  const height = CASE_TOP_Y - FLOOR_Y

  const plank = (w, h, d, x, y, z, along, ease = 0.013) => {
    const k = 0.9 + rnd() * 0.16
    const g = ease ? new RoundedBoxGeometry(w, h, d, 2, ease) : new BoxGeometry(w, h, d)
    build.add(g, new Matrix4().makeTranslation(x, y, z), '#ffffff',
      grain(along, [rnd(), rnd()], [k, k * 0.985, k * 0.97]))
    g.dispose()
  }

  // Shelves, set a hair behind the uprights they are housed in.
  for (const y of shelfBoards()) plank(width, BOARD, depth - 0.012, midX, y, midZ - 0.006, 'x')
  for (const x of [left - BOARD / 2, right + BOARD / 2]) {
    plank(BOARD, height, depth, x, (FLOOR_Y + CASE_TOP_Y) / 2, midZ, 'y')
  }

  // A cornice and a plinth, so it stands on the floor and stops at the top.
  plank(width + BOARD * 2 + 0.16, 0.07, depth + 0.1, midX, CASE_TOP_Y + 0.035, midZ + 0.04, 'x', 0.02)
  plank(width + BOARD * 2 + 0.08, 0.06, depth + 0.05, midX, CASE_TOP_Y - 0.028, midZ + 0.022, 'x', 0.02)
  plank(width + BOARD * 2 + 0.06, 0.34, 0.05, midX, FLOOR_Y + 0.17, CASE_FRONT_Z + 0.02, 'x', 0.014)

  // The back, in boards of its own with a shadow line between each.
  const count = Math.max(6, Math.round(width / 0.42))
  // Let into the uprights, so no light gets in at the corners.
  const each = (width + 0.05) / count
  for (let i = 0; i < count; i++) {
    plank(each - 0.009, height - 0.02, 0.03, left - 0.025 + each * (i + 0.5), (FLOOR_Y + CASE_TOP_Y) / 2,
      CASE_BACK_Z - 0.012, 'y', 0.005)
  }
  plank(width + BOARD, height, 0.01, midX, (FLOOR_Y + CASE_TOP_Y) / 2, CASE_BACK_Z - 0.03, 'y', 0)
  return build.build()
}

/** Skirting along the back wall, under the hanging. */
export function skirting(midX, width) {
  const build = new Assembly()
  const face = WALL_Z + 0.06
  const g = new RoundedBoxGeometry(width, 0.62, 0.07, 2, 0.02)
  build.add(g, new Matrix4().makeTranslation(midX, FLOOR_Y + 0.31, face + 0.035))
  g.dispose()
  const bead = new RoundedBoxGeometry(width, 0.07, 0.11, 2, 0.03)
  build.add(bead, new Matrix4().makeTranslation(midX, FLOOR_Y + 0.05, face + 0.055))
  bead.dispose()
  return build.build()
}
