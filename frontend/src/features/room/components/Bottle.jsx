import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { lampLevel } from '../../photography/album3d/lib/lampLevel'
import { useMotion } from '../../photography/album3d/lib/motion'
import { CASE_FRONT_Z, SHELF_FLOOR_Y } from '../../photography/album3d/lib/room'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { OUTSIDE, REST, SEA, cradle, fittings, glass, glassGeometry, sea } from '../lib/bottle'
import { hand } from '../lib/held'
import { canvasTexture } from '../lib/paper'
import { LENGTH, PAINT, halfBeam, paintShip, ship } from '../lib/ship'
import { BOTTLE } from '../lib/things'
import Holdable from './Holdable'

/** She is 86 cm long in a bottle a little longer than that, all of it to scale. */
const SCALE = 0.86 / LENGTH
const STERN = -0.455
/** The middle of the whole thing, neck and all, which is what it turns about. */
const MIDDLE = (OUTSIDE.left + OUTSIDE.right) / 2

/** KV Sortland in a bottle, on the shelf by the albums. */
export default function Bottle({ x, wood }) {
  const parts = useMemo(() => ({
    glass: glassGeometry(), fittings: fittings(), cradle: cradle(), ship: ship(),
    sea: sea(STERN + 86.3 * SCALE, halfBeam(45, 0) * SCALE),
  }), [])
  const materials = useMemo(() => ({
    glass: glass(),
    ship: inRoom(new MeshStandardMaterial({
      vertexColors: true, roughness: 0.55, map: canvasTexture(PAINT.w, PAINT.h, paintShip),
    })),
    sea: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.22 })),
    cork: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })),
  }), [])
  useEffect(() => () => {
    materials.ship.map.dispose()
    for (const p of [...Object.values(parts), ...Object.values(materials)]) p.dispose()
  }, [parts, materials])

  useMotion(() => {
    materials.glass.uniforms.uLit.value = lampLevel.value * 0.8
    materials.glass.uniforms.uNear.value = hand.t
    return false
  })

  const z = CASE_FRONT_Z - 0.78
  const rest = useMemo(() => ({
    position: [x + MIDDLE, SHELF_FLOOR_Y + REST, z], rotation: [0, 0, 0],
  }), [x, z])
  return (
    <>
      <mesh geometry={parts.cradle} material={wood} position={[x, SHELF_FLOOR_Y, z]} castShadow receiveShadow />
      <Holdable id={BOTTLE} rest={rest} reach={[1.5, 0.66]} pad={1.22} lean={0.17} turn={[2.7, 0.7]} lift={0.04}>
        <group position-x={-MIDDLE}>
          <mesh geometry={parts.ship} material={materials.ship} castShadow receiveShadow
            position={[STERN, SEA, 0]} scale={SCALE} />
          <mesh geometry={parts.sea} material={materials.sea} receiveShadow />
          <mesh geometry={parts.fittings} material={materials.cork} castShadow receiveShadow />
          <mesh geometry={parts.glass} material={materials.glass} renderOrder={6} />
        </group>
      </Holdable>
    </>
  )
}
