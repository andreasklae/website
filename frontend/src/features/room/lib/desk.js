// Where the desk stands, and the computer on it.

import {
  BOARD, CASE_FRONT_Z, FLOOR_Y, METRE, SLIDE_ROOM, WALL_Z,
} from '../../photography/album3d/lib/room.js'
import { SCREEN } from './screen.js'

/** A big old writing desk: 75 cm high, 165 wide and 80 deep. */
export const DESK = { w: 8.8, depth: 4.3, top: FLOOR_Y + 0.75 * METRE, board: 0.16 }

/** Clear of the bookcase, with the lamp hanging between them. */
const GAP = 1.15

export function deskLayout(booksRight) {
  const caseRight = booksRight + SLIDE_ROOM + BOARD
  const left = caseRight + GAP
  const back = WALL_Z + 0.16
  const x = (along) => left + along
  const z = (out) => back + out
  return {
    left,
    right: left + DESK.w,
    back,
    front: back + DESK.depth,
    /** Where the lamp's foot stands: level with the monitor's face, so its light gets past it to the far end. */
    lamp: [x(7.75), DESK.top, z(2.05)],
    /** The middle of the glass. Turned a little toward the rest of the room. */
    screen: { position: [x(4.5), DESK.top + 1.38, z(2.2)], yaw: -0.06, tilt: 0.05 },
    keyboard: { position: [x(4.42), DESK.top, z(3.28)], yaw: -0.02 },
    /** Papers to the left, where there is room to read, and the cards to the right. */
    folder: { position: [x(0.98), DESK.top, z(3.0)], yaw: 0.09 },
    thesis: { position: [x(2.42), DESK.top, z(2.86)], yaw: -0.07 },
    cards: { position: [x(6.62), DESK.top, z(3.3)], yaw: -0.16 },
  }
}

/** Air beside whatever stands at either end. It has to outlast the view drifting with the mouse. */
const ROOM_MARGIN = 0.55

/** The whole wall: bookcase on one side, desk on the other. */
export function roomShot(booksLeft, booksRight) {
  const { right, front } = deskLayout(booksRight)
  return {
    height: 0.35,
    lookY: -1.2,
    tall: 7.7,
    left: { x: booksLeft - 0.2 - ROOM_MARGIN, z: CASE_FRONT_Z },
    right: { x: right + ROOM_MARGIN, z: front },
  }
}

/**
 * Where to stand to have both ends of that wall in view, whatever the window.
 *
 * The desk comes further into the room than the bookcase, so it needs more of
 * the frame: the two ends are solved each at its own depth, not as one flat box.
 */
export function roomStand({ left, right, tall }, fov, aspect) {
  const slope = Math.tan((fov * Math.PI) / 360)
  const across = slope * aspect
  const wide = ((right.x - left.x) / across + left.z + right.z) / 2
  const distance = Math.max(wide, tall / 2 / slope)
  // The same air on both sides, also where the height decides.
  const x = (left.x + right.x + (right.z - left.z) * across) / 2
  return { x, distance }
}

/** The desk from a chair pushed well back: all of the top, and what is on it. */
export function deskShot({ left, right }) {
  return {
    box: [right - left + 0.3, 4.6],
    pad: 1,
    target: [(left + right) / 2, DESK.top + 0.62, 0.3],
    height: DESK.top + 4.7,
  }
}

/** Close up: the glass, and the casing round it. Seen square on, by its own axes. */
export const SCREEN_BOX = [SCREEN.w + 0.3, SCREEN.h + 0.3]
