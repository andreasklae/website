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
import { hand } from '../lib/held'
import { canvasTexture } from '../lib/paper'
import { SHEET, film, paintLeather, paintPrint, pentax } from '../lib/pentax'
import { CAMERA } from '../lib/things'
import Holdable from './Holdable'

/** Its middle, lens and all, which is what it turns about. In millimetres. */
const MIDDLE = [0, 46, 14]
const SCALE = METRE / 1000
const TURN = 0.36

/** A Pentax KX at the end of the shelf, and two rolls of film that stay there. */
export default function Pentax({ x }) {
  const gl = useThree((s) => s.gl)
  const parts = useMemo(() => ({ ...pentax(), film: film() }), [])
  const materials = useMemo(() => {
    const make = (more) => inRoom(new MeshStandardMaterial({ vertexColors: true, ...more }))
    const print = canvasTexture(SHEET, SHEET, paintPrint)
    const grain = wrapped(normalFromCanvas(painted(256, 256, (ctx, w, h) => paintLeather(ctx, w, h, seeded(8))), 0.8), [1, 1])
    return {
      // Satin chrome. More of a mirror than this and it takes the brown of the room.
      metal: make({ roughness: 0.42, metalness: 0.5, envMap: shineOf(gl) }),
      black: make({ roughness: 0.46 }),
      leather: make({ color: '#2b2928', roughness: 0.82, normalMap: grain }),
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

  useMotion(() => {
    materials.metal.envMapIntensity = 0.06 + Math.max(lampLevel.value, hand.t) * 0.8
    materials.glass.envMapIntensity = 0.04 + Math.max(lampLevel.value, hand.t) * 0.6
    return false
  })

  const z = CASE_FRONT_Z - 0.36
  const rest = useMemo(() => {
    const [, y, out] = MIDDLE
    return {
      position: [x + Math.sin(TURN) * out * SCALE, SHELF_FLOOR_Y + y * SCALE, z + Math.cos(TURN) * out * SCALE],
      rotation: [0, TURN, 0],
      scale: SCALE,
    }
  }, [x, z])

  return (
    <>
      <Holdable id={CAMERA} rest={rest} reach={[0.9, 0.62]} pad={1.5} lean={0.12} turn={[2.7, 0.7]} lift={0.04}>
        <group position={MIDDLE.map((v) => -v)}>
          <mesh geometry={parts.metal} material={materials.metal} castShadow receiveShadow />
          <mesh geometry={parts.black} material={materials.black} castShadow receiveShadow />
          <mesh geometry={parts.leather} material={materials.leather} receiveShadow />
          <mesh geometry={parts.print} material={materials.print} receiveShadow />
          <mesh geometry={parts.glass} material={materials.glass} />
        </group>
      </Holdable>
      <mesh geometry={parts.film} material={materials.black} castShadow receiveShadow
        position={[x, SHELF_FLOOR_Y, z]} rotation-y={TURN} scale={SCALE} />
    </>
  )
}
