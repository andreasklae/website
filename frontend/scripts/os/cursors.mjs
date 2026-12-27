// node frontend/scripts/os/cursors.mjs
//
// Draws KlæbOS's mouse pointers into src/features/os/cursors, once at their own
// size and once at double for sharp screens. X is black, a dot is white.

import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SHAPES = {
  arrow: `
X
XX
X.X
X..X
X...X
X....X
X.....X
X......X
X.......X
X........X
X.....XXXXX
X..X..X
X.X X..X
XX  X..X
X    X..X
     X..X
      X..X
      X..X
       XX`,
  hand: `
     XX
    X..X
    X..X
    X..X
    X..X
    X..XXX
    X..X..XXX
    X..X..X..XX
    X..X..X..X.X
XXX X..X..X..X..X
X..XX........X..X
X...X...........X
 X..X...........X
  X.X...........X
  X.............X
   X............X
   X...........X
    X..........X
    X..........X
     X........X
     X........X
     XXXXXXXXXX`,
  text: `
 XXX XXX
 ...X...
   .X.
   .X.
   .X.
   .X.
   .X.
   .X.
   .X.
   .X.
   .X.
   .X.
   .X.
   .X.
 ...X...
 XXX XXX`,
  wait: `
XXXXXXXXXXXXX
X...........X
XXXXXXXXXXXXX
 X.........X
 X.........X
 X..X.X.X..X
 X...X.X...X
  X...X...X
   X.....X
    X.X.X
    X...X
    X.X.X
   X.....X
  X...X...X
 X.........X
 X...X.X...X
 X..X.X.X..X
 X.X.X.X.X.X
XXXXXXXXXXXXX
X...........X
XXXXXXXXXXXXX`,
}

const out = fileURLToPath(new URL('../../src/features/os/cursors/', import.meta.url))
mkdirSync(out, { recursive: true })
for (const [name, shape] of Object.entries(SHAPES)) {
  const rows = shape.slice(1).split('\n')
  for (const k of [1, 2]) {
    const px = Buffer.alloc(32 * k * 32 * k * 4)
    for (let y = 0; y < 32 * k; y++) {
      for (let x = 0; x < 32 * k; x++) {
        const c = rows[Math.floor(y / k)]?.[Math.floor(x / k)]
        if (c !== 'X' && c !== '.') continue
        px.fill(c === '.' ? 255 : 0, (y * 32 * k + x) * 4, (y * 32 * k + x) * 4 + 3)
        px[(y * 32 * k + x) * 4 + 3] = 255
      }
    }
    await sharp(px, { raw: { width: 32 * k, height: 32 * k, channels: 4 } }).png({ palette: true }).toFile(`${out}${name}${k === 2 ? '@2x' : ''}.png`)
  }
}
