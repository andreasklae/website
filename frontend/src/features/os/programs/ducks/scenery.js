// What never moves: the northern evening sky and the mountains of Vesterålen.
import { HORIZON, W } from './rules.js'

const SKY = ['#27365f', '#334a76', '#44628c', '#5c7fa3', '#7d9fb8', '#a4bbc4', '#cdccc2', '#efd6b4', '#f8c99a']

// Peaks as [x, height above the horizon].
const FAR = [[0, 24], [18, 38], [30, 28], [44, 50], [52, 40], [63, 46], [84, 14], [104, 22], [118, 44], [126, 36], [134, 54], [150, 26], [172, 10], [196, 16], [214, 36], [226, 30], [238, 48], [258, 22], [276, 40], [290, 33], [304, 52], [320, 34]]
const NEAR = [[0, 22], [22, 26], [48, 8], [74, 3], [92, 1], [110, 0], [196, 0], [212, 4], [232, 15], [250, 11], [270, 24], [296, 17], [320, 27]]

const hash = (n) => ((Math.imul(n + 7, 2654435761) >>> 16) % 1000) / 1000

const heightAt = (peaks, x) => {
  const i = peaks.findIndex((p) => p[0] >= x)
  if (i <= 0) return peaks[0][1]
  const [[ax, ah], [bx, bh]] = [peaks[i - 1], peaks[i]]
  return ah + ((bh - ah) * (x - ax)) / (bx - ax)
}

export function paintScenery(ctx) {
  const px = (color, x, y, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h) }
  const band = HORIZON / SKY.length
  SKY.forEach((color, i) => {
    const top = Math.round(i * band)
    px(color, 0, top, W, Math.round(band) + 1)
    // A dithered seam, so the bands melt into each other.
    if (i) for (let x = 0; x < W; x += 2) { px(color, x, top - 1); px(SKY[i - 1], x + 1, top) }
  })
  // The low sun, and long flat clouds.
  for (let j = -9; j <= 9; j++) {
    const half = Math.round(Math.sqrt(81 - j * j))
    px('#ffe9b8', 180 - half, 76 + j, half * 2)
  }
  for (const [x, y, w] of [[20, 20, 52], [34, 17, 26], [196, 32, 70], [214, 29, 30], [110, 49, 38], [262, 12, 34], [140, 68, 66]]) {
    px('#c9c3cf', x, y, w, 2)
    px('#e9d5cb', x + 4, y - 1, w - 12)
    px('#8c99b3', x + 6, y + 2, w - 10)
  }
  for (let x = 0; x < W; x++) {
    const h = Math.round(heightAt(FAR, x) + hash(x >> 1) * 2)
    const slope = heightAt(FAR, x + 1) - heightAt(FAR, x - 1)
    px(slope > 0 ? '#7385a8' : '#5d7099', x, HORIZON - h, 1, h)
    const snow = Math.round((h - 27) * 0.55 + hash(x) * 4)
    if (snow > 0) px(slope > 0 ? '#f6e6e0' : '#c2cbe0', x, HORIZON - h, 1, snow)
    if (h > 18 && hash(x * 3) > 0.8) px('#c2cbe0', x, HORIZON - h + Math.max(snow, 0) + 3, 1, 3)
  }
  for (let x = 0; x < W; x++) {
    const h = Math.round(heightAt(NEAR, x) + hash(x) * 1.6)
    if (h < 1) continue
    px('#2f4a5c', x, HORIZON - h, 1, h)
    px('#46677083', x, HORIZON - h, 1, 1)
    if (h > 3 && hash(x * 5) > 0.55) px('#27404a', x, HORIZON - 3 - (x % 3), 1, 3)
  }
  // Red boathouses on the shore, and a lighthouse on its skerry.
  for (const x of [238, 247, 281]) {
    px('#a8362f', x, HORIZON - 4, 6, 4)
    px('#2a2233', x, HORIZON - 5, 6)
    px('#2a2233', x + 1, HORIZON - 6, 4)
    px('#ffdd8a', x + 2, HORIZON - 3, 2, 1)
  }
  px('#26394a', 104, HORIZON - 2, 16, 2)
  px('#f2efe6', 110, HORIZON - 12, 4, 10)
  px('#c8343a', 110, HORIZON - 9, 4, 3)
  px('#22263a', 109, HORIZON - 14, 6, 2)
  px('#ffe27a', 111, HORIZON - 14, 2, 1)
}
