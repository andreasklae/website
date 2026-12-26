import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2,
} from 'three'
import { parquet } from './parquet'
import { inRoom } from './roomLight'
import { timber } from './timber'

/** What can be grown, how big it is at first, and how big in the end. */
const KINDS = {
  timber: { make: ({ w, h }) => timber(w, h), coarse: { w: 256, h: 128 }, fine: { w: 2048, h: 1024 } },
  parquet: { make: ({ w }) => parquet(w), coarse: { w: 128, h: 128 }, fine: { w: 2048, h: 2048 } },
}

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
  const old = material[slot]
  material[slot] = texture(made[SLOTS[slot]], (slot !== 'map' && made.relief) || made, slot === 'map')
  if (old) { material[slot].repeat.copy(old.repeat); old.dispose() }
}

/**
 * A material of `kind`: 'timber', which the bookcase and the desk are made of, or
 * 'parquet' for the floor. A coarse piece of it is there at once; the fine one
 * is made on another thread and takes its place. `options` go to the material.
 */
export function useTimber(kind = 'timber', options = {}) {
  const invalidate = useThree((s) => s.invalidate)
  const material = useMemo(() => {
    const m = inRoom(new MeshStandardMaterial({
      roughness: 1, metalness: 0, normalScale: new Vector2(0.6, 0.6), ...options,
    }))
    const made = KINDS[kind].make(KINDS[kind].coarse)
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
    worker.postMessage({ kind, ...KINDS[kind].fine })
    return () => { worker.terminate(); cancelAnimationFrame(frame) }
  }, [material, invalidate])

  useEffect(() => () => {
    material.map.dispose(); material.normalMap.dispose(); material.roughnessMap.dispose(); material.dispose()
  }, [material])
  return material
}
