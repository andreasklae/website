// What else is on the shelves.
//
// A bookcase with five books in it and seven bare boards is a shop display.
// These are the rest of somebody's things: old cloth spines, a few lying flat,
// boxes of prints. None of it can be picked up, so all of it is one mesh.

import {
  BoxGeometry, CylinderGeometry, Euler, Matrix4, Quaternion, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Assembly } from './assemble.js'
import { seeded } from './material.js'
import { BOARD, CASE_FRONT_Z, SHELF_FLOOR_Y, shelfBoards } from './room.js'

const CLOTHS = [
  '#5a2f27', '#2d3b33', '#2b3346', '#6b5636', '#443a31', '#5f5440', '#3b2a2a',
  '#4a5148', '#6f6148', '#51382a', '#2a2a2d', '#6e3f2c', '#3d4a55', '#7a6d56',
]
const GILT = '#a8864a'
const PAPER = '#cfc3a8'

const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new Matrix4().compose(
    new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)
  )

const unit = new BoxGeometry(1, 1, 1)
// Half a drum, facing out: a rounded spine.
const spine = new CylinderGeometry(0.5, 0.5, 1, 8, 1, false, -Math.PI / 2, Math.PI)
const band = new CylinderGeometry(0.5, 0.5, 1, 8, 1, true, -Math.PI / 2, Math.PI)

/** A book standing with its spine to the room, its foot at the origin. */
function book(build, place, { w, h, d, colour, bands }) {
  const put = (g, m, c) => build.add(g, place.clone().multiply(m), c)
  const board = 0.014
  for (const side of [-1, 1]) put(unit, at(side * (w - board) / 2, h / 2, -d / 2, 0, 0, 0, board, h, d), colour)
  put(unit, at(0, h / 2, -d / 2 - 0.008, 0, 0, 0, w - board * 2, h - 0.034, d - 0.03), PAPER)
  put(spine, at(0, h / 2, -0.002, 0, 0, 0, w, h, w * 0.42), colour)
  for (const y of bands) put(band, at(0, h * y, -0.001, 0, 0, 0, w * 1.012, 0.011, w * 0.42 * 1.03), GILT)
}

const PATTERNS = [[], [], [0.12, 0.88], [0.1, 0.13, 0.87, 0.9], [0.72, 0.84], [0.2, 0.8], [0.5]]

/** Fills one opening, left to right, leaving the odd gap somebody else left. */
function fill(build, rnd, { left, right, floor, room }) {
  const front = CASE_FRONT_Z - 0.13
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  let x = left + 0.03
  while (x < right - 0.2) {
    const kind = rnd()
    const space = right - x

    if (kind < 0.13 && space > 1.1) {
      // Lying flat, one on another.
      let y = floor
      const count = 2 + Math.floor(rnd() * 3)
      for (let i = 0; i < count; i++) {
        const w = 0.09 + rnd() * 0.09
        const h = 0.92 + rnd() * 0.16 - i * 0.05
        // Laid down, the book's height runs along the shelf.
        const m = at(x + 0.03, y + w / 2, front - rnd() * 0.05, 0, (rnd() - 0.5) * 0.09, -Math.PI / 2)
        book(build, m, { w, h, d: 0.78, colour: pick(CLOTHS), bands: pick(PATTERNS) })
        y += w + 0.002
      }
      x += 1.16
    } else if (kind < 0.24 && space > 0.85) {
      // A box of prints, with a label on its end.
      const w = 0.56 + rnd() * 0.12
      const h = 0.5 + rnd() * 0.16
      const colour = pick(['#3a3834', '#59503f', '#46362c'])
      build.add(unit, at(x + w / 2, floor + h / 2, front - 0.42, 0, 0, 0, w, h, 0.84), colour)
      build.add(unit, at(x + w / 2, floor + h - 0.09, front - 0.42, 0, 0, 0, w + 0.022, 0.18, 0.862), colour)
      build.add(unit, at(x + w / 2, floor + h * 0.38, front + 0.002, 0, 0, 0, w * 0.42, h * 0.2, 0.004), '#d8ccb0')
      x += w + 0.06
    } else if (kind < 0.29) {
      x += 0.1 + rnd() * 0.22
    } else {
      // A run of standing books, the last of them leaning on the rest.
      const run = 5 + Math.floor(rnd() * 8)
      const series = rnd() < 0.22 ? { colour: pick(CLOTHS), bands: pick(PATTERNS), h: 1.0 + rnd() * 0.25, w: 0.1 + rnd() * 0.05 } : null
      for (let i = 0; i < (series ? Math.min(run, 5) : run) && x < right - 0.2; i++) {
        const w = series?.w ?? 0.06 + rnd() * 0.13
        const h = Math.min(room - 0.12, series?.h ?? 0.88 + rnd() * 0.42)
        const spec = {
          w, h, d: 0.68 + rnd() * 0.2,
          colour: series?.colour ?? pick(CLOTHS), bands: series?.bands ?? pick(PATTERNS),
        }
        const last = i === run - 1 && !series && right - x > 0.6
        const z = front - rnd() * 0.05
        if (last) {
          const lean = 0.12 + rnd() * 0.1
          // Pivots on its bottom right corner, its shoulder against the row.
          book(build, at(x + w / 2 + h * Math.sin(lean) + 0.004, floor + (w / 2) * Math.sin(lean), z, 0, 0, lean), spec)
          x += w + h * Math.sin(lean) + 0.06
        } else {
          book(build, at(x + w / 2, floor, z), spec)
          x += w + 0.003
        }
      }
    }
  }
}

/** Every shelf but the albums' own. */
export function otherBooks(left, right) {
  const rnd = seeded(7)
  const build = new Assembly()
  const boards = shelfBoards()
  for (let i = 0; i < boards.length - 1; i++) {
    const floor = boards[i] + BOARD / 2
    if (Math.abs(floor - SHELF_FLOOR_Y) < 0.01) continue // the albums' bay
    fill(build, rnd, { left, right, floor, room: boards[i + 1] - BOARD / 2 - floor })
  }
  return build.build()
}
