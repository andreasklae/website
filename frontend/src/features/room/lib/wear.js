// What has happened to the top of this desk in particular. Rings, ink, and the
// scratches of years, laid over the wood as a sheet that only ever darkens it,
// so it needs no light of its own.

import { CanvasTexture, SRGBColorSpace } from 'three'
import { seeded } from '../../photography/album3d/lib/material.js'

export function wearTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  const rnd = seeded(23)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 1024, 512)

  // Grime works in along the back, where nobody wipes.
  const back = ctx.createLinearGradient(0, 0, 0, 90)
  back.addColorStop(0, 'rgba(70,45,30,0.42)')
  back.addColorStop(1, 'rgba(70,45,30,0)')
  ctx.fillStyle = back
  ctx.fillRect(0, 0, 1024, 90)

  // Where a cup has stood, more than once.
  const cup = (x, y, r, strength) => {
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2
      ctx.strokeStyle = `rgba(60,32,16,${strength * (0.1 + rnd() * 0.24)})`
      ctx.lineWidth = 1 + rnd() * 2.6
      ctx.beginPath()
      ctx.arc(x + rnd() * 1.6, y + rnd() * 1.6, r + (rnd() - 0.5) * 2.4, a, a + 0.3 + rnd() * 1.8)
      ctx.stroke()
    }
  }
  cup(688, 420, 23, 1)
  cup(713, 434, 23, 0.55)
  cup(196, 150, 22, 0.6)

  // Ink, once, wiped up too late.
  ctx.fillStyle = 'rgba(38,34,60,0.42)'
  for (const [x, y, r] of [[378, 462, 5], [386, 468, 2.4], [369, 470, 1.6], [395, 459, 1.2]]) {
    ctx.beginPath()
    ctx.ellipse(x, y, r * 1.2, r, rnd(), 0, Math.PI * 2)
    ctx.fill()
  }

  for (let i = 0; i < 70; i++) {
    const x = rnd() * 1024
    const y = 90 + rnd() * 420
    const a = (rnd() - 0.5) * 1.3
    const len = 8 + rnd() ** 2 * 90
    ctx.strokeStyle = `rgba(48,26,12,${0.06 + rnd() * 0.17})`
    ctx.lineWidth = 0.5 + rnd() * 0.7
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (len / 2) * Math.cos(a), y + (len / 2) * Math.sin(a) + rnd() * 5, x + len * Math.cos(a), y + len * Math.sin(a))
    ctx.stroke()
  }
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}
