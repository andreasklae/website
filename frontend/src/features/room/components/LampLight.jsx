import { useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Color } from 'three'
import { LAMPS, lampLevel } from '../../photography/album3d/lib/lampLevel'
import { useMotion } from '../../photography/album3d/lib/motion'
import { roomUniforms } from '../../photography/album3d/lib/roomLight'
import { PHASES, PLACES, useRoom } from '../lib/store'

/** How long a filament takes to come up to temperature, and to die away. */
const WARM_UP = 1.5
const COOL_DOWN = 0.8
/** Going out to let the other lamp have it. */
const HAND_OVER = 0.35

/** How far up a lamp comes when it is only being pointed at. */
const INVITING = 0.36

export const WARM = new Color('#ffc78e')

/** The lamp that ought to be burning, and how strongly. */
function wanted() {
  const { phase, place, over } = useRoom.getState()
  if (phase !== PHASES.ROOM) return [null, 0]
  if (place === PLACES.SHELF) return [LAMPS.SHELF, 1]
  if (place === PLACES.DESK || place === PLACES.SCREEN) return [LAMPS.DESK, 1]
  if (over === PLACES.SHELF || over === PLACES.DESK) return [over, INVITING]
  return [null, 0]
}

/**
 * The light of whichever lamp is lit. There is one, and it is moved.
 *
 * A light that throws soft shadows is most of what this room costs to draw, and
 * two of them would cost it twice for the sake of the one you are not looking
 * at. So a lamp goes out before the other comes on, and in between, in the dark,
 * the light changes places.
 *
 * `lamps` gives each one its `position`, `candela`, `bulb` size and, if it is not the
 * square of the distance, `decay`; and its shade: `axis`, which way is up it, and `rim`, where it cuts the light off, as
 * the cosine from that axis at which it begins to and at which it has.
 */
export default function LampLight({ lamps }) {
  const light = useRef()
  const gl = useThree((s) => s.gl)
  const state = useRef({ t: 0, elapsed: 0, lit: null }).current

  useMotion((delta) => {
    const [which, target] = wanted()
    // The lamps themselves can be moved by a different set of albums.
    const key = lamps[lampLevel.which]
    if (state.lit !== key && light.current) {
      state.lit = key
      light.current.position.set(...key.position)
      light.current.shadow.radius = key.bulb
      light.current.decay = key.decay ?? 2
      roomUniforms.uLampAxis.value.set(...key.axis)
      roomUniforms.uLampRim.value.set(...key.rim)
      gl.shadowMap.needsUpdate = true
    }

    const other = which && which !== lampLevel.which
    if (other && state.t === 0) {
      lampLevel.which = which
      return true // and it is moved at the start of the next frame, still dark
    }
    const goal = other ? 0 : target
    if (state.t === goal) return false

    state.elapsed += delta
    const rate = delta / (goal > state.t ? WARM_UP : other ? HAND_OVER : COOL_DOWN)
    state.t += Math.sign(goal - state.t) * Math.min(rate, Math.abs(goal - state.t))

    const t = state.t
    const eased = t * t * (3 - 2 * t)
    // A small flicker as the filament catches.
    const catching = goal === 1 && t > 0 && t < 0.45
    const out = eased * (catching ? 1 + Math.sin(state.elapsed * 46) * 0.14 * (1 - t / 0.45) : 1)

    lampLevel.value = out
    roomUniforms.uLamp.value = out
    if (light.current) light.current.intensity = out * key.candela
    return true
  })

  return (
    <pointLight
      ref={light}
      color={WARM}
      intensity={0}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-near={0.25}
      shadow-camera-far={18}
      shadow-bias={0.012}
      shadow-normalBias={0.012}
    />
  )
}
