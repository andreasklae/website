import { weaveWall } from './weave.js'

// Coarse first, then fine: the wall is up in a second or two and sharpens.
self.onmessage = async ({ data: { heights, packed } }) => {
  for (const height of heights) {
    const wall = await weaveWall({ height, packed, canvasFor: (w, h) => new OffscreenCanvas(w, h) })
    self.postMessage(wall, wall.levels.map((l) => l.data.buffer))
  }
}
