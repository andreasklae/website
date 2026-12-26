import { useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import {
  CompressedTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter,
  RGB_S3TC_DXT1_Format, RepeatWrapping, SRGBColorSpace,
} from 'three'

/**
 * Painted once per visit and kept, so coming back to the page is instant.
 * `wall` is the finest there is so far, and `tell` whoever is showing it.
 */
const loom = { started: false, wall: null, tell: null }

/**
 * How finely to paint, coarse then fine. Every desktop can take the packed
 * format; phones mostly cannot, so they get plain colour, smaller, which on a
 * phone's screen is still finer than its pixels.
 */
function sizesFor(gl) {
  const max = gl.capabilities.maxTextureSize
  const packed = gl.extensions.has('WEBGL_compressed_texture_s3tc')
    && gl.extensions.has('WEBGL_compressed_texture_s3tc_srgb') && max >= 5120
  if (!packed) return { packed, heights: [640, 1280] }
  return { packed, heights: [1024, max >= 10240 ? 4096 : 2048] }
}

function deliver(wall) {
  loom.wall = wall
  loom.tell?.(wall)
}

async function weaveHere({ heights, packed }) {
  // No canvas in workers: paint on the page, giving way between strips.
  const { weaveWall } = await import('./weave.js')
  for (const height of heights) {
    deliver(await weaveWall({
      height,
      packed,
      canvasFor: (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
      rest: () => new Promise((done) => setTimeout(done, 30)),
    }))
  }
}

function start(sizes) {
  loom.started = true
  const here = () => weaveHere(sizes).catch((error) => {
    // Bare plaster is a fine wall, but say why it is there.
    loom.started = false
    console.warn('[album3d] the wall could not be painted', error)
  })
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return here()
  const worker = new Worker(new URL('./wall.worker.js', import.meta.url), { type: 'module' })
  let left = sizes.heights.length
  worker.onmessage = ({ data }) => {
    deliver(data)
    if (--left === 0) worker.terminate()
  }
  worker.onerror = () => {
    worker.terminate()
    if (!loom.wall) here()
  }
  worker.postMessage(sizes)
}

function textureFrom({ width, height, levels }, packed) {
  const texture = packed
    ? new CompressedTexture(levels, width, height, RGB_S3TC_DXT1_Format)
    : new DataTexture(levels[0].data, width, height)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  // Its first row is the ceiling, and packed pixels cannot be turned over on
  // the way in, so it is read upside down instead.
  texture.repeat.y = -1
  texture.offset.y = 1
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = !packed
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/** The wall's texture: null until there is one, and a finer one later. */
export function useWall() {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const [texture, setTexture] = useState(null)

  useEffect(() => {
    const sizes = sizesFor(gl)
    const show = (wall) => {
      setTexture(textureFrom(wall, sizes.packed))
      invalidate()
    }
    loom.tell = show
    if (loom.wall) show(loom.wall)
    if (!loom.started) start(sizes)
    return () => { if (loom.tell === show) loom.tell = null }
  }, [gl, invalidate])

  useEffect(() => () => texture?.dispose(), [texture])

  return texture
}
