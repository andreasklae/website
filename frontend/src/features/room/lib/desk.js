// Where the desk stands, and the computer on it.

import {
  BOARD, FLOOR_Y, METRE, SLIDE_ROOM, WALL_Z,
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

/** The whole wall: bookcase on one side, desk on the other. */
export function roomShot(booksLeft, booksRight) {
  const { right } = deskLayout(booksRight)
  const left = booksLeft - 0.6
  return {
    box: [right + 0.4 - left, 7.4],
    pad: 1.04,
    target: [(left + right + 0.4) / 2, -1.2, 0],
    height: 0.35,
  }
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
