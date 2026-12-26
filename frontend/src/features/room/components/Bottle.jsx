import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MeshStandardMaterial } from 'three'
import { lampLevel } from '../../photography/album3d/lib/lampLevel'
import { prefersReducedMotion, useMotion } from '../../photography/album3d/lib/motion'
import { CASE_FRONT_Z, SHELF_FLOOR_Y } from '../../photography/album3d/lib/room'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { shineOf } from '../../photography/album3d/lib/shine'
import { OUTSIDE, REST, cradle, fittings, glass, glassGeometry, sea } from '../lib/bottle'
import { hand } from '../lib/held'
import { SEA, riding, seaMaterial } from '../lib/ocean'
import { canvasTexture } from '../lib/paper'
import { LENGTH, PAINT, halfBeam, paintShip, ship } from '../lib/ship'
import { useRoom } from '../lib/store'
import { BOTTLE } from '../lib/things'
import Holdable from './Holdable'

/** She is 86 cm long in a bottle a little longer than that, all of it to scale. */
const SCALE = 0.86 / LENGTH
const STERN = -0.455
/** What she pitches and rolls about: her middle, at the waterline. */
const AMIDSHIPS = 0.43
const BOW = STERN + 86.3 * SCALE

/** Seconds for the sea to get up, and to go down again. */
const RISING = 0.7
const FALLING = 2.6
/** How it slops in the glass when the bottle is turned: how fast, and how soon it is over. */
const SLOP = { rate: 8.5, damping: 0.17, most: 0.2 }
const within = (v, most) => Math.min(most, Math.max(-most, v))
/** The middle of the whole thing, neck and all, which is what it turns about. */
const MIDDLE = (OUTSIDE.left + OUTSIDE.right) / 2

/**
 * KV Sortland in a bottle, on the shelf by the albums.
 *
 * The sea runs while the bottle is in your hand or pointed at, and dies down
 * after. Not all the time: anything that never rests has the whole room drawn
 * again for every frame of it.
 */
export default function Bottle({ x, wood }) {
  const gl = useThree((s) => s.gl)
  const boat = useRef()
  const grip = useRef({ t: 0, yaw: 0, pitch: 0 })
  const water = useRef({ life: 0, time: 0, yaw: 0, pitch: 0, slop: [0, 0], speed: [0, 0], heave: 0, nod: 0, roll: 0 }).current
  const parts = useMemo(() => ({
    glass: glassGeometry(), fittings: fittings(), cradle: cradle(), ship: ship(),
    sea: sea(),
  }), [])
  const ocean = useMemo(() => seaMaterial(BOW, halfBeam(45, 0) * SCALE, shineOf(gl)), [gl])
  const materials = useMemo(() => ({
    glass: glass(),
    ship: inRoom(new MeshStandardMaterial({
      vertexColors: true, roughness: 0.55, map: canvasTexture(PAINT.w, PAINT.h, paintShip),
    })),
    sea: ocean.material,
    cork: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })),
  }), [ocean])
  useEffect(() => () => {
    materials.ship.map.dispose()
    for (const p of [...Object.values(parts), ...Object.values(materials)]) p.dispose()
  }, [parts, materials])

  useMotion((delta) => {
    const lit = Math.max(lampLevel.value * 0.8, hand.t)
    materials.glass.uniforms.uLit.value = lampLevel.value * 0.8
    materials.glass.uniforms.uNear.value = hand.t
    materials.sea.envMapIntensity = 0.03 + lit * 1.5

    const { held, over } = useRoom.getState()
    const up = (held === BOTTLE || over === BOTTLE) && !prefersReducedMotion()
    if (!up && water.life === 0 && boat.current.userData.placed) return false
    water.life = Math.min(1, Math.max(0, water.life + (up ? delta / RISING : -delta / FALLING)))
    // It is time that slows down and stops, not the waves that shrink: a sea does not go flat.
    water.time += delta * water.life * water.life * (3 - 2 * water.life)

    // Turned, the water is left behind, runs up the glass, and slops back.
    const { t, yaw, pitch } = grip.current
    const step = Math.max(delta, 1e-3)
    const push = [((pitch - water.pitch) / step) * 0.11 * t, ((yaw - water.yaw) / step) * 0.022 * t]
    water.pitch = pitch
    water.yaw = yaw
    for (const i of [0, 1]) {
      water.speed[i] += ((within(push[i], SLOP.most) - water.slop[i]) * SLOP.rate ** 2 - water.speed[i] * 2 * SLOP.damping * SLOP.rate) * delta
      water.slop[i] = within(water.slop[i] + water.speed[i] * delta, SLOP.most) * (water.life === 0 ? 0 : 1)
    }
    ocean.uniforms.uTime.value = water.time
    ocean.uniforms.uTilt.value.set(water.slop[0], water.slop[1])

    // She is heavy, and a little behind the water.
    const now = riding(water.time, water.slop)
    const k = boat.current.userData.placed ? 1 - Math.exp(-delta * 5) : 1
    water.heave += (now.heave - water.heave) * k
    water.nod += (now.pitch - water.nod) * k
    water.roll += (now.roll - water.roll) * k
    boat.current.position.y = SEA + water.heave
    boat.current.rotation.set(water.roll, 0, water.nod)
    boat.current.userData.placed = true
    if (held !== BOTTLE && lampLevel.value > 0) gl.shadowMap.needsUpdate = true
    return water.life > 0
  })

  const z = CASE_FRONT_Z - 0.78
  const rest = useMemo(() => ({
    position: [x + MIDDLE, SHELF_FLOOR_Y + REST, z], rotation: [0, 0, 0],
  }), [x, z])
  return (
    <>
      <mesh geometry={parts.cradle} material={wood} position={[x, SHELF_FLOOR_Y, z]} castShadow receiveShadow />
      <Holdable id={BOTTLE} rest={rest} reach={[1.5, 0.66]} pad={1.22} lean={0.17} turn={[2.7, 0.7]} lift={0.04} grip={grip}>
        <group position-x={-MIDDLE}>
          <group ref={boat} position={[STERN + AMIDSHIPS, SEA, 0]}>
            <mesh geometry={parts.ship} material={materials.ship} castShadow receiveShadow position-x={-AMIDSHIPS} scale={SCALE} />
          </group>
          <mesh geometry={parts.sea} material={materials.sea} receiveShadow />
          <mesh geometry={parts.fittings} material={materials.cork} castShadow receiveShadow />
          <mesh geometry={parts.glass} material={materials.glass} renderOrder={6} />
        </group>
      </Holdable>
    </>
  )
}
