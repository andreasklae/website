import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { lampLevel } from '../../photography/album3d/lib/lampLevel'
import { normalFromCanvas, seeded } from '../../photography/album3d/lib/material'
import { useMotion } from '../../photography/album3d/lib/motion'
import { CASE_FRONT_Z, METRE, SHELF_FLOOR_Y } from '../../photography/album3d/lib/room'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { shineOf } from '../../photography/album3d/lib/shine'
import { painted, wrapped } from '../../photography/album3d/lib/surfaces'
import { canvasTexture } from '../lib/paper'
import { SHEET, film, paintLeather, paintPrint, pentax } from '../lib/pentax'

/** What the photographs were taken with, at the end of the shelf. It stays there. */
export default function Pentax({ x }) {
  const gl = useThree((s) => s.gl)
  const parts = useMemo(() => ({ ...pentax(), film: film() }), [])
  const materials = useMemo(() => {
    const make = (more) => inRoom(new MeshStandardMaterial({ vertexColors: true, ...more }))
    const print = canvasTexture(SHEET, SHEET, paintPrint)
    const grain = wrapped(normalFromCanvas(painted(256, 256, (ctx, w, h) => paintLeather(ctx, w, h, seeded(8))), 1.5), [1, 1])
    return {
      metal: make({ roughness: 0.36, metalness: 0.82, envMap: shineOf(gl) }),
      black: make({ roughness: 0.46 }),
      leather: make({ color: '#211f1e', roughness: 0.6, normalMap: grain }),
      print: make({ map: print, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      glass: make({ map: print, roughness: 0.08, metalness: 0.1, envMap: shineOf(gl) }),
    }
  }, [gl])

  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  useEffect(() => () => {
    materials.print.map.dispose()
    materials.leather.normalMap.dispose()
    Object.values(materials).forEach((m) => m.dispose())
  }, [materials])

  // It has only the lit room to shine with.
  useMotion(() => {
    materials.metal.envMapIntensity = 0.06 + lampLevel.value * 0.95
    materials.glass.envMapIntensity = 0.04 + lampLevel.value * 0.6
    return false
  })

  return (
    <group position={[x, SHELF_FLOOR_Y, CASE_FRONT_Z - 0.36]} rotation-y={0.36} scale={METRE / 1000}>
      <mesh geometry={parts.metal} material={materials.metal} castShadow receiveShadow />
      <mesh geometry={parts.black} material={materials.black} castShadow receiveShadow />
      <mesh geometry={parts.leather} material={materials.leather} receiveShadow />
      <mesh geometry={parts.print} material={materials.print} receiveShadow />
      <mesh geometry={parts.glass} material={materials.glass} />
      <mesh geometry={parts.film} material={materials.black} castShadow receiveShadow />
    </group>
  )
}
