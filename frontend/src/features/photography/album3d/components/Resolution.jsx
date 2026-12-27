import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { motion } from '../lib/motion'
import { MODES, useAlbumStore } from '../lib/store'

/**
 * Pixels per point, best first: the room, and an open album. The room is all
 * soft light and cloth; an album is photographs, and gets every pixel there is.
 */
const ROOM = [1.5, 1.25, 1, 0.8]
const READING = [2, 1.5, 1.25, 1]

/** When most frames are slower than this, it is one step too many. */
const SLOW = 1 / 42
/** And at this there is no waiting for a good moment. */
const CRAWLING = 1 / 18
/** Compiling the scene is slow once, and says nothing about how it runs. */
const SETTLING_IN = 4000
const REST = 260
const SAMPLE = 60

/**
 * How finely the scene is drawn.
 *
 * Measured, and only ever revised downward: a picture that keeps changing its
 * mind is worse than a plain one. Changing it at all means giving the canvas
 * back and asking for another, which is a tenth of a second nobody would
 * notice in a still picture and everybody would in a turning page. So it is
 * only ever done at rest.
 */
export default function Resolution() {
  const setDpr = useThree((s) => s.setDpr)
  const seen = useRef({ tier: 0, slow: 0, times: [], timer: 0, since: performance.now() }).current

  const apply = () => {
    const { mode } = useAlbumStore.getState()
    const reading = mode === MODES.OPEN || mode === MODES.ZOOM
    setDpr(Math.min(window.devicePixelRatio || 1, (reading ? READING : ROOM)[seen.tier]))
  }

  useEffect(() => {
    apply()
    return () => clearTimeout(seen.timer)
  }, [])

  useFrame((_, delta) => {
    const now = performance.now()
    if (now - motion.last > 60) return // drawn for some reason other than movement

    if (delta < 0.12 && now - seen.since > SETTLING_IN) {
      seen.times.push(delta)
      if (seen.times.length === SAMPLE) {
        // The middle one, not the average: a single long pause while something
        // loads says nothing about how fast this machine draws. And twice
        // running, since something else may have been busy.
        const typical = seen.times.sort((a, b) => a - b)[SAMPLE / 2]
        seen.times = []
        seen.slow = typical > SLOW ? seen.slow + 1 : 0
        if (seen.slow > 1 && seen.tier < ROOM.length - 1) {
          seen.tier++
          seen.slow = 0
          if (typical > CRAWLING) apply()
        }
      }
    }

    clearTimeout(seen.timer)
    seen.timer = setTimeout(apply, REST)
  })

  return null
}
