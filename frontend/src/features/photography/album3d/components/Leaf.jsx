import { useEffect, useMemo } from 'react'
import { Mesh } from 'three'
import { edgeMaterial, leafGeometry, leafShadow, leafUniforms, pageMaterial } from '../lib/leafMaterial'
import { showFace } from '../lib/showFace'

const nothing = () => null

/**
 * One leaf that can turn. The album moves it, through `register`: a turn is
 * four numbers handed to the shader, and React has no part in it.
 */
export default function Leaf({ n, front, back, sheets, register }) {
  const leaf = useMemo(() => {
    const uniforms = leafUniforms()
    const materials = [
      pageMaterial(uniforms, { hingeLeft: true }),
      pageMaterial(uniforms, { hingeLeft: false }),
      edgeMaterial(uniforms, { sheets, bends: true }),
    ]
    const mesh = new Mesh(leafGeometry, materials)
    mesh.customDistanceMaterial = leafShadow(uniforms)
    mesh.castShadow = mesh.receiveShadow = true
    // Its real shape is only known on the card.
    mesh.frustumCulled = false
    mesh.raycast = nothing
    return { mesh, uniforms, materials }
  }, [sheets])

  useEffect(() => register(n, leaf), [n, leaf, register])
  useEffect(() => { showFace(leaf.materials[0], front) })
  useEffect(() => { showFace(leaf.materials[1], back) })
  useEffect(() => () => {
    leaf.materials.forEach((m) => m.dispose())
    leaf.mesh.customDistanceMaterial.dispose()
  }, [leaf])

  return <primitive object={leaf.mesh} />
}
