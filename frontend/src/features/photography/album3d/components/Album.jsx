import { useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Leaf from './Leaf'
import { blockCentre } from '../lib/blockLayout'
import { useBinding } from '../lib/useBinding'
import { blockGeometry, boardGeometry, gutterGeometry, pageGeometry, spineGeometry } from '../lib/bookGeometry'
import {
  CLOSE_SECONDS, FAN, LEAD, TURN_SECONDS, boardThickness, ease, leafThickness,
  liveRange, pileOffset, seat, spinePose, tangentAt,
} from '../lib/bookShape'
import { PAGE_WIDTH, PAGE_HEIGHT } from '../lib/dimensions'
import { edgeMaterial, leafUniforms, pageMaterial } from '../lib/leafMaterial'
import { useMotion } from '../lib/motion'
import { showFace } from '../lib/showFace'
import { DETAIL_SCALE, FaceTextureManager } from '../lib/textures'
import { FACE_W, FACE_H } from '../lib/faceCanvas'
import { focusBoxFor, worldPointFor } from '../lib/focus'
import { MODES, spreadFaceIndices, useAlbumStore, visibleFaceIndices } from '../lib/store'

/** Touch devices have no hover, so every hover affordance needs a tap path. */
const isTouch = (event) => event.pointerType === 'touch' || event.pointerType === 'pen'
const nothing = () => null

/** Roughly how thick one sheet of card is, for the lines on the fore edge. */
const SHEET = 0.0065

/**
 * The bound album: boards, spine, and the leaves between them.
 *
 * Rendered for EVERY album on the shelf, selected or not, so choosing one adds
 * almost nothing to the scene. What an album looks like shut is two boards, a
 * spine and one solid block of paper. Only the few leaves around the open
 * spread are ever separate, bending sheets; everything under them stays block,
 * and the block gives up a leaf as the reader reaches it.
 *
 * `full` is the album's compiled layout, which only the chosen album needs.
 */
export default function Album({
  full, sheetCount, active, language, planeZ = 0, hingeX = 0,
  depth, pageDepth, colours, albumId, cover, spineTexture = null,
}) {
  const mode = useAlbumStore((s) => s.mode)
  // The reading state belongs to whichever album is in your hands. Every album
  // reads from the same store, so an unchosen one has to be pinned shut or
  // they all open together.
  const page = useAlbumStore((s) => (active ? s.page : 0))
  const heldStack = useAlbumStore((s) => s.heldStack)
  const narrow = useAlbumStore((s) => s.narrow)
  const setHoveredSlot = useAlbumStore((s) => s.setHoveredSlot)
  const zoom = useAlbumStore((s) => s.zoom)
  const takeStack = useAlbumStore((s) => s.takeStack)
  const unzoom = useAlbumStore((s) => s.unzoom)
  const setFocus = useAlbumStore((s) => s.setFocus)
  const next = useAlbumStore((s) => s.next)
  const prev = useAlbumStore((s) => s.prev)

  const { invalidate } = useThree()
  const [, forceRepaint] = useState(0)

  const manager = useMemo(
    () => (active && full
      ? new FaceTextureManager(full, {
          language,
          colours,
          budget: 18,
          onUpdate: () => { forceRepaint((n) => n + 1); invalidate() },
        })
      : null),
    [active, full, invalidate, colours]
  )

  useEffect(() => () => manager?.dispose(), [manager])
  useEffect(() => { manager?.setLanguage(language) }, [manager, language])

  const leaves = full ? full.sheets.length : sheetCount
  const faceCount = manager?.faceCount() ?? 0

  const reading = active && (mode === MODES.OPEN || mode === MODES.ZOOM)

  // ---- turning -------------------------------------------------------------

  // How far over each leaf is, 0 to 1. Not React state: it changes every frame.
  const anim = useRef({ over: [], closing: false }).current
  if (anim.over.length !== leaves) {
    anim.over = Array.from({ length: leaves }, (_, n) => anim.over[n] ?? 0)
  }

  // The spread the leaves are heading for. It steps after `page`, so a jump of
  // several cascades instead of moving as one.
  const [shown, setShown] = useState(page)
  const [settled, setSettled] = useState(0)
  useEffect(() => {
    if (shown === page || anim.closing) return undefined
    if (page === 0 && shown > 0) {
      // Shutting a book is one movement: everything on the left comes over
      // together, however many leaves that is.
      anim.closing = true
      invalidate()
      return undefined
    }
    const timer = setTimeout(
      () => setShown((n) => n + Math.sign(page - n)),
      Math.abs(page - shown) > 2 ? 50 : shown === 0 ? 0 : 130
    )
    return () => clearTimeout(timer)
  }, [page, shown, settled, anim, invalidate])

  // Which leaves have to be separate: those by the spread, and any in the air.
  const live = useMemo(() => {
    let [lo, hi] = liveRange(shown, leaves)
    for (let n = 1; n < leaves - 1; n++) {
      if (anim.over[n] > 0 && anim.over[n] < 1) { lo = Math.min(lo, n); hi = Math.max(hi, n) }
    }
    return active ? { lo, hi } : { lo: 1, hi: 0 }
  }, [shown, leaves, active, anim, settled])

  // Keep only the textures the current spread and its neighbours need. The
  // boards' outsides are the album's own cover, painted by AlbumBook.
  useEffect(() => {
    if (!manager) return
    const wanted = new Set(visibleFaceIndices(shown, faceCount))
    for (let n = live.lo; n <= live.hi; n++) {
      if (anim.over[n] > 0 && anim.over[n] < 1) { wanted.add(2 * n); wanted.add(2 * n + 1) }
    }
    wanted.delete(0)
    wanted.delete(faceCount - 1)
    // The spread itself last, which is what makes it the first to be painted.
    const order = [...wanted].sort((a, b) => Math.abs(b - 2 * shown + 0.5) - Math.abs(a - 2 * shown + 0.5))
    order.forEach((i) => manager.acquire(i))
    manager.keepOnly(order)
    invalidate()
  }, [shown, live, faceCount, manager, invalidate, anim])

  // Once the spread has settled, repaint the two faces in front of the reader
  // from the full-sized images. Never during a turn: a page you are on the way
  // past is not worth the memory. The spread is already readable when this
  // starts, and it sharpens in place.
  useEffect(() => {
    if (!manager || heldStack) return undefined
    if (mode !== MODES.OPEN && mode !== MODES.ZOOM) return undefined
    const timer = setTimeout(() => {
      manager.detail(spreadFaceIndices(shown, faceCount), narrow ? 1.25 : DETAIL_SCALE)
    }, TURN_SECONDS * 1000 + 100)
    return () => clearTimeout(timer)
  }, [manager, shown, faceCount, mode, narrow, heldStack])

  // ---- the parts -----------------------------------------------------------

  const thickness = leafThickness(pageDepth)
  const board = boardThickness(pageDepth)
  const sheets = Math.max(1, Math.round(pageDepth / SHEET))
  const binding = useBinding({ colours, albumId, cover, spineTexture })

  const parts = useMemo(() => {
    const uniforms = leafUniforms()
    return {
      uniforms,
      left: edgeMaterial(uniforms, { sheets: 1 }),
      right: edgeMaterial(uniforms, { sheets: 1 }),
      insideFront: pageMaterial(uniforms, { hingeLeft: false, bends: false }),
      insideBack: pageMaterial(uniforms, { hingeLeft: true, bends: false }),
    }
  }, [])
  useEffect(() => () => {
    parts.left.dispose(); parts.right.dispose()
    parts.insideFront.dispose(); parts.insideBack.dispose()
  }, [parts])
  useEffect(() => {
    showFace(parts.insideFront, manager?.entries.get(1))
    showFace(parts.insideBack, manager?.entries.get(faceCount - 2))
  })

  const refs = {
    front: useRef(), back: useRef(), spine: useRef(),
    left: useRef(), right: useRef(), hitLeft: useRef(), hitRight: useRef(),
  }
  const flying = useRef(new Map()).current
  const placed = useRef(false)
  const register = useCallback((n, leaf) => {
    flying.set(n, leaf)
    placed.current = false
    invalidate()
    return () => { if (flying.get(n) === leaf) flying.delete(n) }
  }, [flying, invalidate])
  // Whatever React has just changed, the parts have to be put back in place.
  useEffect(() => { placed.current = false; invalidate() }, [live, leaves, depth, pageDepth, invalidate])

  useMotion((delta) => {
    const { over } = anim
    let moving = false
    for (let n = 0; n < leaves; n++) {
      const target = !anim.closing && n < shown ? 1 : 0
      if (over[n] === target) continue
      moving = true
      const pace = delta / (anim.closing ? CLOSE_SECONDS : TURN_SECONDS)
      over[n] = target ? Math.min(1, over[n] + pace) : Math.max(0, over[n] - pace)
    }
    if (!moving && placed.current) {
      if (anim.wasMoving) {
        anim.wasMoving = false
        if (anim.closing) { anim.closing = false; setShown(0) }
        setSettled((n) => n + 1)
      }
      return false
    }
    placed.current = true
    anim.wasMoving = moving

    let turned = 0
    let stir = 0
    for (let n = 0; n < leaves; n++) {
      const e = ease(over[n])
      turned += e
      stir = Math.max(stir, Math.sin(Math.PI * e))
    }
    const opened = ease(over[0])
    const fan = FAN * opened
    const angleOf = (n) => tangentAt(0, over[n], { fan })

    parts.uniforms.uMotion.value = stir
    parts.uniforms.uOpen.value = opened

    const place = (object, angle, offset) => {
      if (!object) return
      seat(object, angle, offset)
      object.rotation.y = -angle
    }
    place(refs.front.current, angleOf(0), pileOffset(0, turned, pageDepth) - thickness / 2)
    place(refs.back.current, angleOf(leaves - 1), pileOffset(leaves - 1, turned, pageDepth) + thickness / 2)

    if (refs.spine.current) {
      const spine = spinePose(angleOf(0), turned, leaves, pageDepth)
      refs.spine.current.position.z = spine.z
      refs.spine.current.rotation.y = spine.angle
      refs.spine.current.scale.z = spine.length
    }

    const block = (object, material, from, to) => {
      if (!object) return
      const count = to - from + 1
      object.visible = count > 0
      if (count <= 0) return
      object.scale.z = count * pageDepth
      material.userData.sheets.value = count * sheets
      place(object, angleOf(from), pileOffset((from + to) / 2, turned, pageDepth))
    }
    block(refs.left.current, parts.left, 1, live.lo - 1)
    block(refs.right.current, parts.right, Math.max(live.hi, live.lo - 1) + 1, leaves - 2)

    for (const [n, { mesh, uniforms }] of flying) {
      const e = ease(over[n])
      const lift = Math.sin(Math.PI * e)
      uniforms.uTurn.value = over[n]
      uniforms.uLead.value = anim.closing ? 0 : LEAD
      uniforms.uFan.value = fan
      uniforms.uMotion.value = stir
      uniforms.uOpen.value = opened
      // In the pile a leaf is as thick as its share of the block; in the air
      // it is a single sheet of card.
      uniforms.uThick.value = anim.closing
        ? thickness
        : thickness + (Math.min(thickness, 0.008) - thickness) * lift
      seat(mesh, tangentAt(0, over[n], { fan }), pileOffset(n, turned, pageDepth))
    }

    place(refs.hitRight.current, fan, 0.004)
    place(refs.hitLeft.current, Math.PI - fan, -0.004)
    return true
  }, { casts: true })

  // ---- hover / hit testing -------------------------------------------------

  const hoverTimer = useRef(null)
  const currentHit = useRef(null)

  const clearTimers = () => {
    clearTimeout(hoverTimer.current); hoverTimer.current = null
  }

  /** Maps a pointer hit on a page face to the album slot under the cursor. */
  const hitTest = useCallback((event, faceIndex) => {
    const entry = manager?.entries.get(faceIndex)
    if (!entry || !event.uv) return null
    const x = event.uv.x * FACE_W
    const y = (1 - event.uv.y) * FACE_H
    return entry.hitboxes.find(
      (h) => x >= h.rect.x && x <= h.rect.x + h.rect.w && y >= h.rect.y && y <= h.rect.y + h.rect.h
    ) || null
  }, [manager])

  const handlePointerMove = useCallback((event, faceIndex) => {
    if (isTouch(event)) return // a touch "move" is a drag, not a hover
    if (!manager || heldStack) return
    if (mode !== MODES.OPEN && mode !== MODES.ZOOM) return

    event.stopPropagation()
    const sheetIndex = Math.floor(faceIndex / 2)
    const hit = hitTest(event, faceIndex)

    const key = hit ? `${faceIndex}:${hit.index}` : null
    const sameSlot = key === currentHit.current
    currentHit.current = key
    clearTimers()
    // Repeat moves within one photograph must still be processed — that is
    // what pans the camera. Only the cursor/hover bookkeeping is skipped.

    // Left the photograph's own borders: fall back to the whole spread.
    if (!hit) {
      setHoveredSlot(null)
      document.body.style.cursor = ''
      setFocus(null)
      return
    }

    if (!sameSlot) setHoveredSlot({ faceIndex, ...hit })

    // Anything with something to read or look at closely.
    const leanable = hit.slot.kind !== 'cover' && hit.slot.kind !== 'back-cover'
    if (!sameSlot) document.body.style.cursor = 'pointer'

    if (!leanable) { setFocus(null); return }

    // The camera is about to move in on this photograph, which is the one
    // moment it is magnified past what the page derivative can carry. Fetch
    // the full-sized one for this image alone; it repaints in place when it
    // lands, and does nothing at all if it is already held.
    if (!sameSlot) {
      const source = hit.slot.kind === 'stack' ? hit.slot.photos?.[0] : hit.slot
      manager.sharpen(faceIndex, source)
    }

    // The anchor — the spot on the page you actually pointed at — is captured
    // once, when the pointer arrives on a slot. Picking it again every frame
    // would read it back through the camera that is moving because of it,
    // which is the feedback that made earlier versions oscillate.
    const previous = useAlbumStore.getState().focus
    const keep = sameSlot && previous
    const ndc = { x: event.pointer.x, y: event.pointer.y }

    setFocus({
      // Captured once, together with the screen position it was captured at,
      // so the zoom can hold that exact spot under the pointer.
      anchor: keep
        ? previous.anchor
        : worldPointFor(event.uv.x, event.uv.y, sheetIndex, shown, hingeX),
      ndc0: keep ? previous.ndc0 : ndc,
      // Live pointer, in normalised device coordinates: pure screen space, so
      // it cannot feed back into the camera that consumes it.
      ndc,
      box: focusBoxFor(hit.rect, sheetIndex, shown, hingeX),
      // The plane the anchor lives on. Without it the camera solves against
      // an undefined depth and the whole rig goes to NaN.
      z: planeZ,
    })
  }, [mode, hitTest, setHoveredSlot, setFocus, shown, heldStack, manager, planeZ, hingeX])

  const handlePointerOut = useCallback(() => {
    currentHit.current = null
    clearTimers()
    setHoveredSlot(null)
    document.body.style.cursor = ''
    setFocus(null)
  }, [setHoveredSlot, setFocus])

  const handleClick = useCallback((event, faceIndex) => {
    if (!manager || heldStack) return
    if (mode !== MODES.OPEN && mode !== MODES.ZOOM) return
    event.stopPropagation()

    const hit = hitTest(event, faceIndex)

    if (hit?.slot.kind === 'stack') {
      event.stopPropagation()
      takeStack(hit.slot)
      return
    }
    if (hit?.slot.kind === 'photo') {
      event.stopPropagation()
      // Clicking commits to the photograph, at full size and pin-sharp.
      // On touch, where there is no hover to lean in with, this is the way in.
      if (useAlbumStore.getState().mode === MODES.ZOOM) unzoom()
      else zoom({ ...hit.slot, faceIndex })
      return
    }

    // Clicking bare paper turns the page, in the direction of the click.
    event.stopPropagation()
    if (useAlbumStore.getState().mode === MODES.ZOOM) { unzoom(); return }
    if (faceIndex < 2 * shown) prev(); else next()
  }, [mode, hitTest, shown, prev, next, zoom, unzoom, takeStack, heldStack, manager])

  useEffect(() => () => { clearTimers(); document.body.style.cursor = '' }, [])

  // ---- placement -----------------------------------------------------------

  // The spine stays put and the leaves move around it: the book never slides,
  // in any state. Only its thickness is centred.
  const centre = blockCentre(depth, pageDepth)
  const flyers = []
  for (let n = live.lo; n <= live.hi; n++) flyers.push(n)

  return (
    // A quarter turn puts the album into the reader's frame, which is the one
    // lib/bookShape.js is written in.
    <group position={[centre, 0, 0]} rotation-y={Math.PI / 2}>
      <mesh ref={refs.spine} geometry={spineGeometry} material={binding.spine} castShadow receiveShadow raycast={nothing} />

      <group ref={refs.front}>
        <mesh geometry={boardGeometry(board, 1)} material={binding.board} castShadow receiveShadow raycast={nothing} />
        {active && (
          <mesh geometry={pageGeometry} material={parts.insideFront} receiveShadow raycast={nothing}
            position={[PAGE_WIDTH, 0, -0.0012]} rotation-y={Math.PI} />
        )}
      </group>
      <group ref={refs.back}>
        <mesh geometry={boardGeometry(board, -1)} material={binding.board} castShadow receiveShadow raycast={nothing} />
        {active && (
          <mesh geometry={pageGeometry} material={parts.insideBack} receiveShadow raycast={nothing}
            position={[0, 0, 0.0012]} />
        )}
      </group>

      {/* The sewn folds down the middle: what is behind a leaf at the hinge while
          it stands up in the air. */}
      {active && shown > 0 && (
        <mesh geometry={gutterGeometry} material={binding.fold} raycast={nothing}
          position={[0, 0, -pageDepth * 0.7]} scale={[1, 1, depth * 0.6]} />
      )}

      <mesh ref={refs.left} geometry={blockGeometry} material={parts.left} castShadow receiveShadow raycast={nothing} />
      <mesh ref={refs.right} geometry={blockGeometry} material={parts.right} castShadow receiveShadow raycast={nothing} />

      {flyers.map((n) => (
        <Leaf key={n} n={n} sheets={sheets} register={register}
          front={manager?.entries.get(2 * n)} back={manager?.entries.get(2 * n + 1)} />
      ))}

      {/* What the pointer is tested against: two flat rectangles, where every
          leaf of the album used to be searched triangle by triangle. */}
      {reading && shown < leaves && (
        <mesh ref={refs.hitRight} geometry={pageGeometry} visible={false}
          onPointerMove={(e) => handlePointerMove(e, 2 * shown)}
          onPointerOut={handlePointerOut}
          onClick={(e) => handleClick(e, 2 * shown)} />
      )}
      {reading && shown > 0 && (
        <group ref={refs.hitLeft}>
          <mesh geometry={pageGeometry} visible={false} position={[PAGE_WIDTH, 0, 0]} rotation-y={Math.PI}
            onPointerMove={(e) => handlePointerMove(e, 2 * shown - 1)}
            onPointerOut={handlePointerOut}
            onClick={(e) => handleClick(e, 2 * shown - 1)} />
        </group>
      )}
    </group>
  )
}

export { PAGE_WIDTH, PAGE_HEIGHT }
