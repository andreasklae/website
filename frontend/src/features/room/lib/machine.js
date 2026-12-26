// The computer and the desk, as solids. Plain for now: the shapes and sizes are
// the real ones, the detail is still to come.

import { ExtrudeGeometry, Matrix4, Path, Shape } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { grain } from '../../photography/album3d/lib/joinery.js'
import { seeded } from '../../photography/album3d/lib/material.js'
import { FLOOR_Y } from '../../photography/album3d/lib/room.js'
import { DESK } from './desk.js'
import { SCREEN } from './screen.js'

const CASE = '#cbbf9f'
const DARK = '#3a352c'
const KEYS = '#ded4b8'

const at = (x, y, z) => new Matrix4().makeTranslation(x, y, z)
const rounded = (shape, w, h, r) => {
  const x = -w / 2, y = -h / 2
  shape.moveTo(x + r, y)
  shape.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r)
  shape.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  shape.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r)
  shape.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y)
  return shape
}

/** Built round the middle of the glass, which is the origin and faces +z. */
export function computer() {
  const build = new Assembly()
  const solid = (w, h, d, r, x, y, z, colour) => {
    const g = new RoundedBoxGeometry(w, h, d, 3, r)
    build.add(g, at(x, y, z), colour)
    g.dispose()
  }
  const W = 2.06
  const H = 2.0
  // The glass is nearer the top; the space under it is for the disk drive.
  const midY = -0.2

  solid(W, H, 1.5, 0.07, 0, midY, -0.8, CASE)
  solid(W - 0.24, H - 0.3, 0.4, 0.09, 0, midY + 0.02, -1.6, CASE)

  // The front, with the opening for the tube.
  const face = rounded(new Shape(), W, H, 0.1)
  const hole = rounded(new Path(), SCREEN.w - 0.02, SCREEN.h - 0.02, SCREEN.radius)
  const pts = hole.getPoints(6)
  pts.forEach((p) => { p.y -= midY })
  face.holes.push(new Path(pts))
  const front = new ExtrudeGeometry(face, {
    depth: 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 6,
  })
  build.add(front, at(0, midY, -0.012), CASE)
  front.dispose()

  // Drive, and the badge.
  solid(0.62, 0.034, 0.03, 0.01, 0.42, -0.86, 0.062, DARK)
  solid(0.2, 0.085, 0.03, 0.012, 0.42, -0.86, 0.056, DARK)
  solid(0.13, 0.05, 0.02, 0.008, -0.72, -0.86, 0.068, '#7f9c86')

  // It stands on a foot, a little back from the front.
  solid(1.5, 0.2, 1.3, 0.04, 0, midY - H / 2 - 0.07, -0.85, '#b5a988')
  return build.build()
}

/** The keyboard, its front edge toward +z, resting on y = 0. */
export function keyboard() {
  const build = new Assembly()
  const g = new RoundedBoxGeometry(1.95, 0.11, 0.72, 3, 0.04)
  build.add(g, new Matrix4().makeRotationX(0.09).setPosition(0, 0.09, 0), CASE)
  g.dispose()
  const key = new RoundedBoxGeometry(0.105, 0.07, 0.105, 2, 0.018)
  const bar = new RoundedBoxGeometry(0.72, 0.07, 0.105, 2, 0.018)
  const tilt = new Matrix4().makeRotationX(0.09)
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 14; k++) {
      if (r === 4 && k > 3 && k < 10) continue
      build.add(key, tilt.clone().setPosition(-0.82 + k * 0.126, 0.165 - (r - 2) * 0.0115, (r - 2) * 0.126),
        r === 0 || k === 0 || k === 13 ? '#a89c7c' : KEYS)
    }
  }
  build.add(bar, tilt.clone().setPosition(0, 0.142, 0.252), KEYS)
  key.dispose()
  bar.dispose()
  return build.build()
}

/** Origin at the left end, against the wall, on the floor. */
export function desk() {
  const rnd = seeded(7)
  const build = new Assembly()
  const plank = (w, h, d, x, y, z, along, r = 0.015) => {
    const g = new RoundedBoxGeometry(w, h, d, 2, r)
    build.add(g, at(x, y, z), '#ffffff', grain(along, [rnd(), rnd()]))
    g.dispose()
  }
  const height = DESK.top - FLOOR_Y
  // The top is made up of boards, as a wide one has to be.
  const boards = 5
  const each = DESK.depth / boards
  for (let i = 0; i < boards; i++) {
    plank(DESK.w, DESK.board, each - 0.004, DESK.w / 2, height - DESK.board / 2, each * (i + 0.5), 'x')
  }
  const under = height - DESK.board
  for (const x of [0.22, DESK.w - 0.22]) plank(0.16, under, DESK.depth - 0.3, x, under / 2, DESK.depth / 2, 'y')
  plank(DESK.w - 0.5, under * 0.62, 0.08, DESK.w / 2, under * 0.69, 0.3, 'x')
  plank(DESK.w - 0.5, 0.5, 0.08, DESK.w / 2, under - 0.25, DESK.depth - 0.3, 'x')
  return build.build()
}
