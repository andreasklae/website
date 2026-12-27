import { useThree } from '@react-three/fiber'
import { easing } from 'maath'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { MODES, SIDES, useAlbumStore } from '../lib/store'
import { LEAN_DISTANCE, anchoredTarget } from '../lib/focus'
import { MAX_DISTANCE, ZOOM, fitDistance, shelfDistance, shelfShot } from '../lib/shelfView'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../lib/dimensions'
import { prefersReducedMotion, useMotion } from '../lib/motion'
import { TURNED_X } from './AlbumBook'
import { lampLevel } from '../lib/lampLevel'
import { between, facingPose, pageMatrix, screenMatrix, toCss, windowRect } from '../../../room/lib/screen'
import { SCREEN_BOX, roomStand } from '../../../room/lib/desk'
import { wheelSteps } from '../../../room/lib/wheel'
import computer, { layComputer, pageShown } from '../../../room/lib/computer'
import stage, { pageAspect, place as placePage } from '../../../room/lib/stage'
import { PHASES, PLACES, pinned, useRoom } from '../../../room/lib/store'
import { THINGS } from '../../../room/lib/things'
import { turnHeld } from '../../../room/lib/held'
import { travel } from '../../../room/lib/travel'

/** Seconds from the page to the computer it is on, and from the room back into it. */
const PULL_BACK = 1.7
const GO_IN = 2.2
/** Then the browser goes down into the bar: how long it is left standing first, and how long it takes. */
const STAND = 0.35
const PUT_AWAY = 0.3
/** Slow to start, slow to stop. */
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
/** Whoever has asked for less movement is simply there, instead of travelling. */
const taking = (seconds) => (prefersReducedMotion() ? 1e-4 : seconds)
/** The lamps go out before you leave. This much light is out. */
const DARK = 0.04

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

/** How far the view drifts with the pointer: at the shelf, and across the room. */
const SHELF_PARALLAX = { x: 0.3, y: 0.12 }
const ROOM_PARALLAX = { x: 0.55, y: 0.22 }
const DESK_PARALLAX = { x: 0.34, y: 0.16 }
const STILL = { x: 0, y: 0 }

export default function CameraRig({ shelfWidth = 1.4, shots, screen, host }) {
  const mode = useAlbumStore((s) => s.mode)
  const narrow = useAlbumStore((s) => s.narrow)
  const side = useAlbumStore((s) => s.side)
  const focus = useAlbumStore((s) => s.focus)
  const page = useAlbumStore((s) => s.page)
  const planeZ = useAlbumStore((s) => s.planeZ)
  const activeX = useAlbumStore((s) => s.activeX)
  const hoveredX = useAlbumStore((s) => s.hoveredX)
  const shelfZoom = useAlbumStore((s) => s.shelfZoom)
  const phase = useRoom((s) => s.phase)
  const place = useRoom((s) => s.place)
  const held = useRoom((s) => s.held)
  const { camera, gl, size, pointer: mouse, invalidate } = useThree()
  // With something in your hand the mouse turns that, and you stand still.
  const pointer = held ? STILL : mouse
  const trip = useRef({ t: 0, from: null, put: null, pose: { position: new Vector3(), look: new Vector3() } }).current
  const current = useRef(new Vector3(0, 0, 0))
  // Kept across frames so the lean eases from the resting distance.
  const dist = useRef({ value: 4 }).current

  // The wheel, and a two-finger pinch, move the shelf view in and out. The
  // listener is not passive because the page must not scroll underneath it.
  useEffect(() => {
    const el = gl.domElement
    const steps = wheelSteps()
    const onWheel = (e) => {
      e.preventDefault()
      const { mode: now, shelfZoom: zoom, zoomShelfBy } = useAlbumStore.getState()
      const { place: here, over, held: inHand, go, hold, back } = useRoom.getState()
      if (now !== MODES.SHELF) return
      // As far back as the shelf goes, further back is the room.
      const zooming = !inHand && here === PLACES.SHELF && !(e.deltaY > 0 && zoom <= ZOOM.min * 1.02)
      if (zooming) zoomShelfBy(Math.exp(-e.deltaY * 0.0016))
      // Out is a step back, and in is a step toward whatever is pointed at.
      const step = steps(e.deltaY, e.timeStamp, zooming)
      if (inHand) { if (step && !turnHeld(-step)) { if (step < 0) back() } }
      else if (step < 0 && here !== PLACES.ROOM) back()
      else if (step > 0 && THINGS[over]) hold(over)
      else if (step > 0 && over) go(over)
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
    const unsubscribe = [useAlbumStore, useRoom].map((s) => s.subscribe(() => invalidate()))
    return () => { el.removeEventListener('pointermove', onMove); unsubscribe.forEach((f) => f()) }
  }, [gl, invalidate])

  // Each visit to the shelf starts from the same place, and so does holding
  // something: right up against the books there is no room for a hand.
  useEffect(() => { if (place === PLACES.SHELF) useAlbumStore.getState().resetShelfZoom() }, [place, held !== null])

  const glass = useMemo(() => screenMatrix(screen), [screen])

  /** Standing back from something, looking at all of it. */
  const poseAt = (shot, parallax, aspect) => {
    const distance = Math.min(MAX_DISTANCE, fitDistance(camera.fov, aspect, shot.box, shot.pad))
    return drifting(shot.target, shot.height, distance, parallax)
  }
  /** Looking at a point from straight in front of it, and swaying with the mouse. */
  const drifting = ([x, y, z], height, distance, parallax) => {
    const dx = pointer.x * parallax.x
    const dy = pointer.y * parallax.y
    return {
      position: [x + dx, height + dy, distance],
      look: [x + dx * 0.35, y + dy * 0.35, z],
    }
  }
  const roomPose = (aspect) => {
    const { x, distance } = roomStand(shots.room, camera.fov, aspect)
    return drifting([x, shots.room.lookY, 0], shots.room.height, distance, ROOM_PARALLAX)
  }

  /** Close up on the screen, square on to it and still: you are using it. */
  const screenPose = (aspect) => {
    const distance = fitDistance(camera.fov, aspect, SCREEN_BOX, 1)
    const at = (x, y, z) => new Vector3(x, y, z).applyMatrix4(glass).toArray()
    return {
      position: at(0, 0, distance),
      look: at(0, 0, 0),
    }
  }

  const POSES = {
    [PLACES.ROOM]: roomPose,
    [PLACES.DESK]: (aspect) => poseAt(shots.desk, DESK_PARALLAX, aspect),
    [PLACES.SCREEN]: screenPose,
  }

  /** The desktop and the website, laid on the glass for wherever the camera now is. */
  const showPage = (moving) => {
    camera.updateMatrixWorld()
    const lay = (rect, page) => {
      const a = pageMatrix(camera, glass, rect, size, page)
      return a && toCss(a)
    }
    placePage(layComputer(lay, pageAspect(), stage, moving), moving, pageShown())
  }

  /** The browser window, on its way down into the bar or up from it. True once it is there. */
  const putBrowser = (away, delta) => {
    trip.put = MathUtils.clamp((trip.put ?? (away ? -STAND / PUT_AWAY : 1)) + (away ? delta : -delta) / taking(PUT_AWAY), away ? -STAND / PUT_AWAY : 0, 1)
    computer.away = ease(Math.max(0, trip.put))
    return trip.put === (away ? 1 : 0)
  }

  /** The move between the page and the computer it is on, either way. */
  const travelling = (delta, aspect) => {
    const near = facingPose(glass, windowRect(pageAspect()), camera.fov, (size.width - stage.width) / stage.height)
    const entering = phase === PHASES.ENTERING
    if (!trip.from) {
      const far = screenPose(aspect)
      if (entering) { computer.away = 0; trip.put = null }
      // Out to the screen, or in from wherever you were standing.
      trip.from = entering
        ? { position: new Vector3(...far.position), look: new Vector3(...far.look) }
        : { position: camera.position.clone(), look: current.current.clone() }
      trip.t = 0
      // From close up there is less of the way left, though never none.
      const ratio = trip.from.position.distanceTo(near.look) / near.position.distanceTo(near.look)
      trip.share = MathUtils.clamp(Math.log(ratio) / Math.log(9), 0.5, 1)
    } else {
      trip.t = Math.min(1, trip.t + delta / (taking(entering ? PULL_BACK : GO_IN) * trip.share))
    }
    travel.s = entering ? ease(trip.t) : 1 - ease(trip.t)
    const { position, look } = between(near, trip.from, travel.s, trip.pose)
    camera.position.copy(position)
    current.current.copy(look)
    camera.lookAt(look)
    if (trip.t < 1 || (entering && !putBrowser(true, delta))) return true
    trip.from = trip.put = null
    // After this frame has been drawn, not during it.
    queueMicrotask(() => (entering ? useRoom.getState().arrived() : useRoom.getState().left()))
    return true
  }

  useMotion((delta) => {
    const aspect = size.width / Math.max(size.height, 1)
    // On the way out the browser comes up first, while the lamp goes out.
    const up = phase === PHASES.LEAVING && (trip.from !== null || putBrowser(false, delta))
    const going = phase === PHASES.ENTERING || (up && lampLevel.value < DARK)
    // The canvas appears in the frame where it first agrees with the page, and
    // goes in the one where it has become it again.
    if (host.current) host.current.style.opacity = pinned(phase) ? 1 : 0
    const moving = going ? travelling(delta, aspect) : standing(delta, aspect) || phase === PHASES.LEAVING
    if (pinned(phase)) showPage(moving)
    return moving
  })

  /** Easing toward wherever this place, and what you are doing there, puts you. */
  const standing = (delta, aspect) => {
    let moving = false
    if (place !== PLACES.SHELF) {
      const { position, look } = POSES[place](aspect)
      if (phase === PHASES.WAITING) {
        // Nobody is watching: be there already.
        camera.position.set(...position)
        current.current.set(...look)
      }
      moving = easing.damp3(camera.position, position, taking(0.55), delta)
      moving = easing.damp3(current.current, look, taking(0.55), delta) || moving
      camera.lookAt(current.current)
      return moving
    }
    // 1 while the album is still shut, 0 once it is open. There is no shut-at-
    // the-back case any more: reading stops at the last spread, so the album
    // never closes against its own back board — and treating the last spread
    // as "shut" put the camera on the left-hand page instead of the middle.
    const closedSide = page === 0 ? 1 : 0
    const shot = shotFor(mode, { narrow, side, shelfWidth, closedSide, planeZ, activeX, hoveredX })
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
        taking(0.45),
        delta
      )
      moving = easing.damp3(current.current, [shot.target[0] + drift[0] * 0.35, shot.target[1] + drift[1] * 0.35, shot.target[2]], taking(0.45), delta) || moving
    }

    lookTarget.copy(current.current)
    camera.lookAt(lookTarget)
    return moving
  }

  return null
}
