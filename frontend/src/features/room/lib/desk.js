// Where the desk stands, and the computer on it.

import {
  BOARD, FLOOR_Y, METRE, SLIDE_ROOM, WALL_Z,
} from '../../photography/album3d/lib/room.js'
import { SCREEN } from './screen.js'

/** An ordinary desk: 75 cm high, 135 wide. */
export const DESK = { w: 7.2, depth: 3.5, top: FLOOR_Y + 0.75 * METRE, board: 0.15 }

/** Clear of the bookcase, with the lamp hanging between them. */
const GAP = 1.3

export function deskLayout(booksRight) {
  const caseRight = booksRight + SLIDE_ROOM + BOARD
  const left = caseRight + GAP
  const back = WALL_Z + 0.16
  return {
    left,
    right: left + DESK.w,
    back,
    front: back + DESK.depth,
    /** Where the lamp's foot stands: level with the computer's face, on the side the screen is turned to. */
    lamp: [left + 1.3, DESK.top, back + 1.85],
    /** The middle of the glass. Turned a little toward the rest of the room. */
    screen: { position: [left + DESK.w * 0.5, DESK.top + 1.36, 0.02], yaw: -0.13, tilt: 0.05 },
  }
}

/** The whole wall: bookcase on one side, desk on the other. */
export function roomShot(booksLeft, booksRight) {
  const { right } = deskLayout(booksRight)
  const left = booksLeft - 0.6
  return {
    box: [right + 0.5 - left, 7.4],
    pad: 1.06,
    target: [(left + right + 0.5) / 2, -1.25, 0],
    height: 0.35,
  }
}

/** The desk from a chair pushed well back: all of the top, and what is on it. */
export function deskShot({ left, right }) {
  return {
    box: [right - left + 0.5, 3.9],
    pad: 1.03,
    target: [(left + right) / 2, DESK.top + 0.72, 0],
    height: DESK.top + 3.9,
  }
}

/** Close up: the glass, and the casing round it. Seen square on, by its own axes. */
export const SCREEN_BOX = [SCREEN.w + 0.2, SCREEN.h + 0.2]
