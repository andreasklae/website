import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2,
} from 'three'
import { inRoom } from './roomLight'
import { timber } from './timber'

const COARSE = { w: 256, h: 128 }
const FINE = { w: 2048, h: 1024 }

const texture = (data, { w, h }, srgb) => {
  const t = new DataTexture(data, w, h)
  if (srgb) t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

const SLOTS = { map: 'colour', normalMap: 'normal', roughnessMap: 'rough' }

const dress = (material, made, slot) => {
  material[slot]?.dispose()
  material[slot] = texture(made[SLOTS[slot]], made, slot === 'map')
}

/**
 * The wood the bookcase and the desk are made of. A coarse piece of it is there
 * at once; the fine one is made on another thread and takes its place.
 */
export function useTimber() {
  const invalidate = useThree((s) => s.invalidate)
  const material = useMemo(() => {
    const m = inRoom(new MeshStandardMaterial({
      vertexColors: true, roughness: 1, metalness: 0, normalScale: new Vector2(0.6, 0.6),
    }))
    const made = timber(COARSE.w, COARSE.h)
    for (const slot of Object.keys(SLOTS)) dress(m, made, slot)
    return m
  }, [])

  useEffect(() => {
    let worker
    try {
      worker = new Worker(new URL('./timber.worker.js', import.meta.url), { type: 'module' })
    } catch { return undefined } // the coarse one will do
    let frame = 0
    worker.onmessage = ({ data }) => {
      worker.terminate()
      // One picture to a frame, so that no frame has to wait for all three.
      const left = Object.keys(SLOTS)
      const next = () => {
        dress(material, data, left.shift())
        invalidate()
        if (left.length) frame = requestAnimationFrame(next)
      }
      frame = requestAnimationFrame(next)
    }
    worker.onerror = () => worker.terminate()
    worker.postMessage(FINE)
    return () => { worker.terminate(); cancelAnimationFrame(frame) }
  }, [material, invalidate])

  useEffect(() => () => {
    material.map.dispose(); material.normalMap.dispose(); material.roughnessMap.dispose(); material.dispose()
  }, [material])
  return material
}
