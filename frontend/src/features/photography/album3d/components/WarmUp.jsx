import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { DataTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { blockGeometry, pageGeometry } from '../lib/bookGeometry'
import { edgeMaterial, leafGeometry, leafShadow, leafUniforms, pageMaterial } from '../lib/leafMaterial'
import { useMotion } from '../lib/motion'
import { CASE_BACK_Z } from '../lib/room'
import { inRoom } from '../lib/roomLight'

/**
 * Has the graphics card build what an open album needs before anyone opens one.
 *
 * A shader is compiled the first time something is drawn with it, and that
 * used to be a fifth of a second in the middle of the first album being taken
 * down. So one of everything is drawn once, out of sight behind the bookcase,
 * in the dark before the lamp comes on. It stays in the scene, hidden, because
 * a shader nobody holds on to is thrown away.
 */
export default function WarmUp() {
  const invalidate = useThree((s) => s.invalidate)
  const frames = useRef(0)

  const group = useMemo(() => {
    const speck = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
    speck.colorSpace = SRGBColorSpace
    speck.needsUpdate = true
    const uniforms = leafUniforms()
    const page = (options, map) => {
      const m = pageMaterial(uniforms, options)
      m.map = map
      return m
    }
    const g = new Group()
    for (const map of [null, speck]) {
      const leaf = new Mesh(leafGeometry, [
        page({ hingeLeft: true }, map), page({ hingeLeft: false }, map),
        edgeMaterial(uniforms, { sheets: 1, bends: true }),
      ])
      leaf.customDistanceMaterial = leafShadow(uniforms)
      leaf.castShadow = leaf.receiveShadow = true
      const inside = new Mesh(pageGeometry, page({ hingeLeft: true, bends: false }, map))
      inside.receiveShadow = true
      g.add(leaf, inside)
    }
    const fold = new Mesh(blockGeometry, inRoom(new MeshStandardMaterial()))
    g.add(fold)
    g.position.set(0, 0, CASE_BACK_Z - 0.06)
    g.scale.setScalar(0.01)
    g.traverse((o) => { o.frustumCulled = false; o.raycast = () => null })
    return g
  }, [])

  useEffect(() => { invalidate() }, [invalidate])
  useEffect(() => () => {
    group.traverse((o) => {
      if (!o.isMesh) return
      for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose() }
      o.customDistanceMaterial?.dispose()
    })
  }, [group])

  useMotion(() => {
    if (!group.visible) return false
    if (++frames.current > 3) group.visible = false
    return true
  }, { casts: true })

  return <primitive object={group} />
}
