import { useThree } from '@react-three/fiber'
import { easing } from 'maath'
import { useEffect, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { MODES, SIDES, useAlbumStore } from '../lib/store'
import { LEAN_DISTANCE, anchoredTarget } from '../lib/focus'
import { fitDistance, shelfDistance, shelfShot } from '../lib/shelfView'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../lib/dimensions'
import { useMotion } from '../lib/motion'
import { TURNED_X } from './AlbumBook'

// One place decides where the camera is. Each mode names the box it has to
// frame; the distance is then solved from the live canvas aspect, so nothing
// is ever cropped — on a short desktop window or a tall phone.
const lookTarget = new Vector3()

/**
 * The box and look-at point for the current mode.
 *
 * The open-album case is the one that matters on a phone: a two-page spread is
 * ~2.7 units wide, which on a portrait screen would be framed so small the
 * photographs are unreadable. Narrow viewports therefore frame a single page
 * and step through them one at a time.
 */
function shotFor(mode, { narrow, side, shelfWidth, closedSide, planeZ, activeX, hoveredX }) {
  // Leaning in on a hovered photograph. Padded well past the photo's own edges
  // so this reads as moving closer to the page, not as replacing it.
  switch (mode) {
    case MODES.COVER:
      return {
        box: [PAGE_WIDTH * 1.14, PAGE_HEIGHT * 1.1],
        // A shut album lies wholly to one side of its binding, so the cover's
        // middle is half a page off the hinge. The camera moves to meet it
        // rather than the book sliding to meet the camera.
        // The cover's own middle: half a page along from the hinge.
        target: [activeX + TURNED_X + PAGE_WIDTH / 2, 0, planeZ],
        height: 0.02,
        pad: 1.3,
      }
    case MODES.OPEN:
    case MODES.ZOOM: {
      // Still shut: the cover lies wholly to one side of the binding.
      if (closedSide) {
        return {
          box: [PAGE_WIDTH * 1.14, PAGE_HEIGHT * 1.1],
          target: [activeX + TURNED_X + closedSide * (PAGE_WIDTH / 2), 0, planeZ],
          height: 0.02,
          pad: 1.3,
        }
      }
      if (narrow) {
        const x = TURNED_X + (side === SIDES.RIGHT ? PAGE_WIDTH / 2 : -PAGE_WIDTH / 2)
        return {
          box: [PAGE_WIDTH * 1.1, PAGE_HEIGHT * 1.06],
          target: [activeX + x, -0.02, planeZ],
          height: 0.18,
          pad: 1.1,
        }
      }
      return {
        box: [PAGE_WIDTH * 2.12, PAGE_HEIGHT * 1.06],
        target: [activeX + TURNED_X, -0.07, planeZ],
        // Below the spread looking slightly up: from above, an open album
        // reads as being looked down on rather than held.
        height: mode === MODES.ZOOM ? -0.16 : -0.34,
        pad: mode === MODES.ZOOM ? 1.08 : 1.2,
      }
    }
    default:
      return shelfShot({ shelfWidth, hoveredX, bayHeight: PAGE_HEIGHT * 1.42 })
  }
}

/** How far in the camera goes when leaning on a photograph. */
function leanDistance(shot, focus, fov, aspect) {
  const resting = fitDistance(fov, aspect, shot.box, shot.pad)
  const closeUp = fitDistance(fov, aspect, [focus.box.w, focus.box.h], 1.08)
  return resting + (closeUp - resting) * LEAN_DISTANCE
}

/** How far the shelf drifts with the pointer, as a share of what is on screen. */
const SHELF_PARALLAX = { x: 0.3, y: 0.12 }

export default function CameraRig({ shelfWidth = 1.4 }) {
  const mode = useAlbumStore((s) => s.mode)
  const narrow = useAlbumStore((s) => s.narrow)
  const side = useAlbumStore((s) => s.side)
  const focus = useAlbumStore((s) => s.focus)
  const page = useAlbumStore((s) => s.page)
  const planeZ = useAlbumStore((s) => s.planeZ)
  const activeX = useAlbumStore((s) => s.activeX)
  const hoveredX = useAlbumStore((s) => s.hoveredX)
  const shelfZoom = useAlbumStore((s) => s.shelfZoom)
  const { camera, gl, size, pointer, invalidate } = useThree()
  const current = useRef(new Vector3(0, 0, 0))
  // Kept across frames so the lean eases from the resting distance.
  const dist = useRef({ value: 4 }).current

  // The wheel, and a two-finger pinch, move the shelf view in and out. The
  // listener is not passive because the page must not scroll underneath it.
  useEffect(() => {
    const el = gl.domElement
    const onWheel = (e) => {
      if (useAlbumStore.getState().mode !== MODES.SHELF) return
      e.preventDefault()
      useAlbumStore.getState().zoomShelfBy(Math.exp(-e.deltaY * 0.0016))
    }

    let pinch = null
    const spread = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const onTouchStart = (e) => { if (e.touches.length === 2) pinch = spread(e.touches) }
    const onTouchMove = (e) => {
      if (e.touches.length !== 2 || pinch == null) return
      if (useAlbumStore.getState().mode !== MODES.SHELF) return
      e.preventDefault()
      const now = spread(e.touches)
      useAlbumStore.getState().zoomShelfBy(now / pinch)
      pinch = now
    }
    const onTouchEnd = () => { pinch = null }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
    }
  }, [gl])

  // The shelf drifts with the pointer, so there the pointer is something
  // moving. Everywhere else only a change of state is.
  useEffect(() => {
    const el = gl.domElement
    const onMove = () => { if (useAlbumStore.getState().mode === MODES.SHELF) invalidate() }
    el.addEventListener('pointermove', onMove, { passive: true })
    const unsubscribe = useAlbumStore.subscribe(() => invalidate())
    return () => { el.removeEventListener('pointermove', onMove); unsubscribe() }
  }, [gl, invalidate])

  useMotion((delta) => {
    let moving = false
    // 1 while the album is still shut, 0 once it is open. There is no shut-at-
    // the-back case any more: reading stops at the last spread, so the album
    // never closes against its own back board — and treating the last spread
    // as "shut" put the camera on the left-hand page instead of the middle.
    const closedSide = page === 0 ? 1 : 0
    const shot = shotFor(mode, { narrow, side, shelfWidth, closedSide, planeZ, activeX, hoveredX })
    const aspect = size.width / Math.max(size.height, 1)
    const leaning = focus && (mode === MODES.OPEN || mode === MODES.ZOOM)

    if (leaning) {
      // Ease the distance, then solve the look-at from wherever it has got to,
      // so the anchored spot stays under the pointer throughout the move and
      // not merely once it settles.
      moving = easing.damp(dist, 'value', leanDistance(shot, focus, camera.fov, aspect), 0.3, delta)
      const halfH = dist.value * Math.tan(MathUtils.degToRad(camera.fov) / 2)
      const halfW = halfH * aspect
      const { x, y } = anchoredTarget(focus, halfW, halfH)

      // Square on to the page while leaning: an anchored zoom only holds if
      // the camera is looking straight down its own axis.
      moving = easing.damp3(camera.position, [x, y, focus.z + dist.value], 0.18, delta) || moving
      moving = easing.damp3(current.current, [x, y, focus.z], 0.18, delta) || moving
    } else {
      // On the shelf the viewer sets the distance with the wheel; everywhere
      // else the shot decides it.
      const distance = mode === MODES.SHELF
        ? shelfDistance(shot, camera.fov, aspect, shelfZoom)
        : fitDistance(camera.fov, aspect, shot.box, shot.pad)
      // NaN reaching the camera is unrecoverable — the damping carries it
      // forward for every frame after — so it stops here.
      if (!Number.isFinite(distance)) return false
      dist.value = distance

      // On the shelf the camera drifts with the pointer, which lets you look
      // along the row and gives the books some parallax against each other.
      const drift = mode === MODES.SHELF
        ? [pointer.x * SHELF_PARALLAX.x, pointer.y * SHELF_PARALLAX.y]
        : [0, 0]

      moving = easing.damp3(
        camera.position,
        [
          shot.target[0] + (shot.offsetX ?? 0) + drift[0],
          shot.height + drift[1],
          distance + shot.target[2],
        ],
        0.45,
        delta
      )
      moving = easing.damp3(current.current, [shot.target[0] + drift[0] * 0.35, shot.target[1] + drift[1] * 0.35, shot.target[2]], 0.45, delta) || moving
    }

    lookTarget.copy(current.current)
    camera.lookAt(lookTarget)
    return moving
  })

  return null
}
