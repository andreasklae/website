import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Euler, Quaternion, Vector3 } from 'three'
import { fitDistance } from '../../photography/album3d/lib/shelfView'
import { prefersReducedMotion, useMotion } from '../../photography/album3d/lib/motion'
import { MODES, useAlbumStore } from '../../photography/album3d/lib/store'
import { hand } from '../lib/held'
import { cursor } from '../lib/pointing'
import { PHASES, useRoom } from '../lib/store'
import { THINGS } from '../lib/things'

/** Seconds to take something up, or to put it back. */
const REACH = 0.85
const ease = (t) => t * t * (3 - 2 * t)
const toward = (from, to, by) => from + Math.sign(to - from) * Math.min(Math.abs(to - from), by)

/** Remembers which of its meshes throw a shadow before the first time that is changed. */
const casting = (g, on) => g.traverse((o) => {
  if (!o.isMesh) return
  o.userData.casts ??= o.castShadow
  o.castShadow = on && o.userData.casts
})

const handAt = new Vector3()
const ahead = new Vector3()
const turned = new Quaternion()
const euler = new Euler(0, 0, 0, 'YXZ')

/**
 * Something that can be picked up. Its children are modelled as they are held,
 * upright and facing +z; `rest` says how they lie when they are not: a
 * `position`, a `rotation` [x, y, z], and a `scale` if it is not modelled to size.
 *
 * `reach` is the box that fills the view when it is held, `turn` how far the
 * mouse turns it each way, and `lean` how it is held to begin with. `amount`,
 * if given, is a ref that follows how far into the hand it is. `middle` is how
 * far above its own origin to hold it, for what stands on its foot. `arc` is how
 * high it goes on its way, and `grip` a ref told how it is being turned.
 */
export default function Holdable({
  id, rest, reach, pad = 1.12, turn = [0.3, 0.2], lean = 0, lift = 0.05, middle = 0, arc = 0.3, onUse, amount, grip, children,
}) {
  const group = useRef()
  const size = useThree((s) => s.size)
  const held = useRoom((s) => s.held === id)
  const s = useRef({ t: 0, up: 0, yaw: 0, pitch: 0, casts: true }).current
  const at = useMemo(() => ({
    position: new Vector3(...rest.position),
    turn: new Quaternion().setFromEuler(new Euler(...rest.rotation, 'YXZ')),
  }), [rest])

  useMotion((delta, { camera, pointer, gl }) => {
    const { over } = useRoom.getState()
    const was = s.t + s.up * 7
    s.t = prefersReducedMotion() ? Number(held) : toward(s.t, Number(held), delta / REACH)
    s.up = toward(s.up, Number(over === id && !held), delta * 6)
    const t = ease(s.t)
    if (amount) amount.current = t

    let turning = false
    if (s.t > 0) {
      const yaw = held ? pointer.x * turn[0] : 0
      const pitch = held ? -pointer.y * turn[1] : 0
      const k = 1 - Math.exp(-delta * 7)
      turning = Math.abs(yaw - s.yaw) + Math.abs(pitch - s.pitch) > 0.0008
      s.yaw = turning ? s.yaw + (yaw - s.yaw) * k : yaw
      s.pitch = turning ? s.pitch + (pitch - s.pitch) * k : pitch
      const distance = fitDistance(camera.fov, size.width / size.height, reach, pad)
      if (held) hand.distance = distance
      camera.getWorldDirection(ahead)
      handAt.copy(camera.position).addScaledVector(ahead, distance)
        .addScaledVector(camera.up, -middle)
      turned.setFromEuler(euler.set(lean + s.pitch, s.yaw, 0)).premultiply(camera.quaternion)
    }
    if (grip) Object.assign(grip.current, { t, yaw: s.yaw, pitch: s.pitch })
    const g = group.current
    g.position.lerpVectors(at.position, s.t > 0 ? handAt : at.position, t)
    // Up off the desk before it comes nearer.
    g.position.y += Math.sin(Math.PI * t) * arc * (1 - t) + ease(s.up) * lift
    if (s.t > 0) g.quaternion.slerpQuaternions(at.turn, turned, t)
    else g.quaternion.copy(at.turn)
    // In your hand it is out of the lamp's light, and throws no shadow. So the
    // shadows, which are dear, are drawn again only while it comes and goes.
    const moved = was !== s.t + s.up * 7
    const near = s.t < 0.6
    if (near !== s.casts) {
      s.casts = near
      casting(g, near)
    }
    if (moved) gl.shadowMap.needsUpdate = true
    return moved || turning
  })

  // Out of reach, it is only part of the furniture.
  const within = () => {
    const { phase, place, held: other } = useRoom.getState()
    return phase === PHASES.ROOM && place === THINGS[id].place && !other
      && useAlbumStore.getState().mode === MODES.SHELF
  }
  useEffect(() => () => { cursor(false) }, [held])

  return (
    <group
      ref={group}
      scale={rest.scale ?? 1}
      onPointerMove={(e) => {
        if (held) { e.stopPropagation(); cursor(Boolean(onUse)); return }
        if (!within()) return
        e.stopPropagation()
        cursor(true)
        useRoom.getState().point(id)
      }}
      onPointerOut={() => { cursor(false); if (useRoom.getState().over === id) useRoom.getState().point(null) }}
      onClick={(e) => {
        if (held) { e.stopPropagation(); onUse?.(e); return }
        if (!within()) return
        e.stopPropagation()
        cursor(false)
        useRoom.getState().hold(id)
      }}
    >
      {children}
    </group>
  )
}

export const flatOn = (position, yaw = 0) => ({ position, rotation: [-Math.PI / 2, yaw, 0] })
