import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { useMotion } from '../../photography/album3d/lib/motion'
import { PHASES, useRoom } from '../lib/store'

/** Frames drawn, out of sight, before anyone is shown the room. */
const FRAMES = 6

/**
 * Says when the room can be shown. The first few frames compile every shader
 * and upload every texture, which takes as long as it takes; drawn while the
 * website is still what is on the screen, nobody has to watch it happen.
 */
export default function Ready({ when }) {
  const invalidate = useThree((s) => s.invalidate)
  const phase = useRoom((s) => s.phase)
  const drawn = useRef(0)

  useEffect(() => { if (when && phase === PHASES.WAITING) invalidate() }, [when, phase, invalidate])

  useMotion(() => {
    if (!when || useRoom.getState().phase !== PHASES.WAITING) return false
    if (drawn.current++ < FRAMES) return true
    useRoom.getState().ready()
    return true
  })
  return null
}
