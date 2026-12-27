// Nothing is drawn unless something moved.
//
// The scene used to be redrawn sixty times a second for as long as the page
// was open, five million pixels at a time, to show a room in which nothing was
// happening. The canvas now runs on demand: a component says what it is
// animating, and as long as any of them is still going the next frame is asked
// for. When the last one settles, so does the graphics card.

import { useFrame } from '@react-three/fiber'

/**
 * When anything last moved, in performance.now() time; and how fast time runs,
 * which is 1 except from the console, to look at a turn half way through it.
 */
export const motion = { last: 0, rate: 1 }

/**
 * The first frame after a rest carries the whole of the rest as its delta,
 * which would jump every animation to its end; and a frame that took too long
 * should slow the movement down rather than skip a piece of it.
 */
const step = (delta) => (delta > 0.12 ? 1 / 60 : Math.min(delta, 1 / 20))

/**
 * Runs `fn(delta, state)` each frame. Return true while still moving.
 * `casts` says the thing throws a shadow, so the lamp's shadow map — which is
 * otherwise kept from one frame to the next — has to be drawn again.
 */
export function useMotion(fn, { casts = false } = {}) {
  useFrame((state, delta) => {
    if (!fn(step(delta) * motion.rate, state)) return
    motion.last = performance.now()
    if (casts) state.gl.shadowMap.needsUpdate = true
    state.invalidate()
  })
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
