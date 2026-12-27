// Textures the whole room shares, each painted once.

import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { normalFromCanvas, paintWeave, seedFrom } from './material'

/** A canvas of the given size with `paint` run over it. */
export const painted = (w, h, paint) => {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  // Every one of these is read straight back out again to derive relief from,
  // so say so up front rather than letting the browser guess wrong twice.
  paint(canvas.getContext('2d', { willReadFrequently: true }), w, h)
  return canvas
}

export const wrapped = (canvas, repeat, { srgb = false } = {}) => {
  const tex = new CanvasTexture(canvas)
  if (srgb) tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.repeat.set(repeat[0], repeat[1])
  tex.anisotropy = 8
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  return tex
}

let weave = null
const weaves = new Map()

/** Linen, as relief. One image on the card however many scales it is used at. */
export function weaveNormal(repeat) {
  weave ??= wrapped(
    normalFromCanvas(painted(256, 256, (ctx, w, h) => paintWeave(ctx, w, h, seedFrom('weave'))), 1.1),
    [1, 1]
  )
  const key = repeat.map((n) => n.toFixed(2)).join('x')
  if (!weaves.has(key)) {
    const t = weave.clone()
    t.repeat.set(repeat[0], repeat[1])
    weaves.set(key, t)
  }
  return weaves.get(key)
}
