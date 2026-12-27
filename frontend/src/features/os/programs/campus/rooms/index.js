// One room for each building. A room draws itself round its courses, however many there are,
// and says where each thing is and where on it there is space for words.
import { NEW, PICTURE } from '../buildings.js'
import { hex } from '../color.js'
import { newPen } from '../pen.js'
import { berlin } from './berlin.js'
import { hall } from './hall.js'
import { machine } from './machine.js'
import { media } from './media.js'
import { programming } from './programming.js'
import { scaffold } from './scaffold.js'
import { studio } from './studio.js'
import { tower } from './tower.js'

const ROOMS = { berlin, hall, machine, media, programming, studio, tower, [NEW]: scaffold }

/** Lights that go on and off: the diodes on the servers, and the bulbs round the posters. */
const BLINKING = { machine: ['#59e08a', '#1f4a3a'], media: ['#fff6c8', '#d9a441'] }

export function newRoom(id, n) {
  const pen = newPen(PICTURE.w, PICTURE.h, '#000000')
  const room = ROOMS[id](pen, n)
  const { w, h, px } = pen
  const lamps = []
  const [on, off] = (BLINKING[id] ?? []).map(hex)
  for (let i = 0; on && i < px.length; i++) if (px[i] === on) lamps.push(i)
  const life = lamps.length && ((t, frame) => {
    const beat = Math.floor(t * 4)
    // Pixels two by two, so that a lamp goes on and off in one piece.
    if (t) lamps.forEach((i) => { if (((i % w >> 1) * 7 + (Math.floor(i / w) >> 2) * 3 + beat) % 5 < 2) frame[i] = off })
  })
  return { w, h, px, id: pen.id, life: life || null, ...room }
}
