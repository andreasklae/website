import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { camera, otherBooks } from '../lib/furnish'
import { lampLevel } from '../lib/lampLevel'
import { useMotion } from '../lib/motion'
import { inRoom } from '../lib/roomLight'
import { shineOf } from '../lib/shine'

/** Everything else on the shelves: two meshes and a camera, none of which move. */
export default function Furnishing({ left, right }) {
  const gl = useThree((s) => s.gl)
  const books = useMemo(() => otherBooks(left, right), [left, right])
  const kit = useMemo(() => camera(right - 0.34), [right])
  const materials = useMemo(() => ({
    cloth: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })),
    dull: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })),
    bright: inRoom(new MeshStandardMaterial({
      vertexColors: true, roughness: 0.27, metalness: 0.92, envMap: shineOf(gl), envMapIntensity: 0.9,
    })),
  }), [gl])

  // It has only the lit room to shine with.
  useMotion(() => { materials.bright.envMapIntensity = 0.06 + lampLevel.value * 0.84; return false })

  useEffect(() => () => books.dispose(), [books])
  useEffect(() => () => { kit.dull.dispose(); kit.bright.dispose() }, [kit])
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])

  return (
    <>
      <mesh geometry={books} material={materials.cloth} castShadow receiveShadow />
      <mesh geometry={kit.dull} material={materials.dull} castShadow receiveShadow />
      <mesh geometry={kit.bright} material={materials.bright} castShadow receiveShadow />
    </>
  )
}
