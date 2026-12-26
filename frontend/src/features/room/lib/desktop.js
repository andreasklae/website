// What the computer has on its screen round the browser window: a plain desktop
// and the window's title bar. The window itself is a hole; see screen.js.

import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { SCREEN } from './screen.js'

const W = 1600
const H = Math.round((W * SCREEN.h) / SCREEN.w)
const S = W / SCREEN.w

const INK = '#1d1a16'
const PAPER = '#efe6d2'

export function desktopTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.anisotropy = 8
  return t
}

export function paintDesktop(texture, rect, address) {
  const ctx = texture.image.getContext('2d')
  // A dither, which is how a machine like this got a colour it did not have.
  ctx.fillStyle = '#2f4a40'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#3b5a4e'
  for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 ? 4 : 0; x < W; x += 8) ctx.fillRect(x, y, 4, 4)

  const x = W / 2 + (rect.x - rect.w / 2) * S
  const y = H / 2 - (rect.y + rect.h / 2) * S
  const w = rect.w * S
  const h = rect.h * S
  const bar = rect.bar * S

  ctx.fillStyle = 'rgba(0,0,0,0.42)'
  ctx.fillRect(x + 10, y - bar + 10, w + 6, h + bar + 6)
  ctx.fillStyle = INK
  ctx.fillRect(x - 4, y - bar - 4, w + 8, h + bar + 8)
  ctx.fillStyle = PAPER
  ctx.fillRect(x, y - bar, w, bar - 4)

  // Ruled across, as the title bar of the window in front was.
  ctx.fillStyle = INK
  for (let i = 0; i < 6; i++) ctx.fillRect(x + 12, y - bar + 12 + i * ((bar - 28) / 5), w - 24, 2)
  const box = bar - 22
  ctx.fillStyle = PAPER
  ctx.fillRect(x + 22, y - bar + 8, box + 12, box + 6)
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.strokeRect(x + 28, y - bar + 10, box, box)

  ctx.font = `bold ${Math.round(bar * 0.5)}px "JetBrains Mono", Menlo, Consolas, monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const wide = ctx.measureText(address).width + 36
  ctx.fillStyle = PAPER
  ctx.fillRect(x + w / 2 - wide / 2, y - bar + 4, wide, bar - 12)
  ctx.fillStyle = INK
  ctx.fillText(address, x + w / 2, y - bar / 2 - 1)

  // Behind the page, for the instant before there is one.
  ctx.fillStyle = '#0b0a09'
  ctx.fillRect(x, y, w, h)
  texture.needsUpdate = true
}
