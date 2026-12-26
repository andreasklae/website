import { useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import Album from './Album'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../lib/dimensions'
import { SQUARE, bookThickness } from '../lib/bookShape'
import { useMotion } from '../lib/motion'
import { FACE_H, FACE_W, paintFace } from '../lib/faceCanvas'
import { ensureFonts } from '../lib/fonts'
import { imageCache } from '../lib/textures'
import { useSpineTexture } from '../lib/useSpineTexture'
import { MODES, useAlbumStore } from '../lib/store'
import { depthFor, pageDepthFor } from '../lib/albumDepth'
import { blockCentre } from '../lib/blockLayout'
import { clothFor } from '../lib/cloth'
import { easing } from 'maath'

// Shelved, an album's spine faces the viewer. A quarter turn brings its front
// board round — the same frame the leaves are authored in, so opening simply
// continues from where the turn leaves off.
export const SHELF_ROTATION = 0
export const READING_ROTATION = -Math.PI / 2

/** Where the chosen album finally sits, turned and clear of the row. */
export const FORWARD_Z = PAGE_WIDTH * 0.35

/** Fraction of the movement spent drawing the album straight out. */
const PULL_PHASE = 0.42

// Hovering: lifted off the shelf, eased forward and turned enough to read the
// board. The turn is what needs the room the neighbours make to its right.
const HOVER_LIFT = 0.34
const HOVER_FORWARD = 0.22
const HOVER_SHIFT_X = 0.05
const HOVER_TURN = -0.3

/**
 * Where the album's hinge sits, and how far it has turned, for one eased
 * number running 0 (shelved) to 1 (facing you).
 *
 * A book comes off a shelf in two moves: out, then round. Turning while still
 * between its neighbours sweeps its far edge through them — the edge is a full
 * page from the hinge, so nothing short of drawing it right out will clear.
 *
 * During the turn the hinge tracks PAGE_WIDTH * cos(angle), which holds the
 * far edge at exactly one depth for the whole rotation: the album pivots on
 * its own outer edge, coming back in only as fast as turning allows. That is
 * the constraint the "don't pull it back in faster than it turns" rule
 * describes, solved rather than tuned.
 *
 * Being a pure function of `out`, putting the album back retraces it exactly.
 */
export function poseFor(out, restZ) {
  if (out <= PULL_PHASE) {
    const pulled = PULL_PHASE > 0 ? out / PULL_PHASE : 1
    return { turn: 0, z: pulled * (restZ + PAGE_WIDTH) }
  }
  const turn = (out - PULL_PHASE) / (1 - PULL_PHASE)
  return { turn, z: restZ + PAGE_WIDTH * Math.cos((turn * Math.PI) / 2) }
}

/** Shared by the turn out and the turn back, so one is the reverse of the other. */
export const TURN_SMOOTHING = 0.42

/**
 * The bound album hinges on its spine and its body runs backwards from there,
 * so it is seated on that edge rather than straddling its own origin.
 */
const SPINE_SEAT = -PAGE_WIDTH / 2

/** Depth the chosen album settles at, which is what the camera frames. */
export const READING_PLANE_Z = -PAGE_WIDTH / 2 + PAGE_WIDTH * 0.35

/**
 * Where the hinge ends up once the album has turned.
 *
 * A shut album lies wholly to one side of its binding, so leaving the hinge in
 * the album's own slot puts the whole cover off to that side of the row. Half
 * a page to the left and the cover is centred over the shelf it came from.
 * Applied with the turn, so the album still pulls straight out of its slot
 * before drifting across.
 */
export const TURNED_X = -PAGE_WIDTH / 2

// A cover on the shelf is seen small and at an angle, so it is painted small.
// The one in your hands is painted again at a size worth looking at.
const COVER_SCALE = { shelved: 0.45, held: 1.25 }

/**
 * Paints the front board on mount, so an album's cover is already there the
 * moment it turns. Only the front: nobody ever sees the back of these.
 *
 * Returns the texture and where on it the photograph is, since a print pasted
 * on cloth has none of the cloth's weave and more of a shine.
 */
function useCover(album, language, colours, held) {
  const invalidate = useThree((s) => s.invalidate)
  const [cover, setCover] = useState(null)

  useEffect(() => {
    let cancelled = false
    const canvas = document.createElement('canvas')
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    texture.anisotropy = 8

    // The same face the album's own page 0 is built from.
    const face = {
      role: 'cover',
      slots: [{
        kind: 'cover',
        title: album.title,
        subtitle: album.camera,
        dates: album.dates,
        photo: album.cover,
      }],
    }

    // Painted once, when there is something to paint: the last cover stays up
    // until this one is ready.
    Promise.all([
      ensureFonts(),
      album.cover ? imageCache.load(album.cover, 'page') : null,
    ]).then(() => {
      if (cancelled) return
      const [print] = paintFace(canvas, face, {
        language, images: imageCache.map, scale: held ? COVER_SCALE.held : COVER_SCALE.shelved, ...colours,
      })
      texture.needsUpdate = true
      const r = print?.rect
      const pad = r ? Math.min(r.w, r.h) * 0.05 : 0
      setCover((old) => {
        old?.texture.dispose()
        return {
          texture,
          // Out to the white border, which is wider at the foot.
          print: r ? [(r.x - pad) / FACE_W, 1 - (r.y + r.h + pad * 1.5) / FACE_H, (r.x + r.w + pad) / FACE_W, 1 - (r.y - pad) / FACE_H] : null,
        }
      })
      invalidate()
    })
    return () => { cancelled = true }
  }, [album, language, colours, held, invalidate])

  const last = useRef(null)
  last.current = cover
  useEffect(() => () => last.current?.texture.dispose(), [])

  return cover
}

/**
 * One album on the shelf — the real, bound thing, whether or not it has been
 * chosen. Choosing it turns it and starts painting its faces; it never swaps
 * for a different object, because there is no other object.
 */
export default function AlbumBook({ album, full, index, language, active, partX = 0, shelfX = 0, isLast = false }) {
  const leaves = full ? full.sheets.length : album.sheetCount
  const depth = depthFor(album.id)
  const pageDepth = pageDepthFor(leaves, depth)
  // Where the top of the block ends up once the album has turned: half its own
  // thickness in front of its origin, less half a leaf. Thicker albums sit
  // further forward, so this travels with the album rather than being fixed.
  const pagePlaneZ = READING_PLANE_Z + blockCentre(depth, pageDepth)

  const colours = clothFor(index)
  const cover = useCover(album, language, colours, active)
  const thickness = bookThickness(album.id, leaves)
  const group = useRef()
  const mode = useAlbumStore((s) => s.mode)
  const hoveredAlbum = useAlbumStore((s) => s.hoveredAlbum)
  const setHoveredAlbum = useAlbumStore((s) => s.setHoveredAlbum)
  const setPlaneZ = useAlbumStore((s) => s.setPlaneZ)
  const setActiveX = useAlbumStore((s) => s.setActiveX)
  const setHoveredX = useAlbumStore((s) => s.setHoveredX)
  const selectAlbum = useAlbumStore((s) => s.selectAlbum)


  const spineTexture = useSpineTexture(album, language, index, depth)

  const reading = active && (mode === MODES.OPEN || mode === MODES.ZOOM)
  const hovered = hoveredAlbum === album.id && !active && mode !== MODES.OPEN && mode !== MODES.ZOOM

  // One eased number drives both the pull and the turn, so putting the album
  // back is the exact reverse of taking it out — two separately damped
  // channels drift apart and the reverse never quite matches. The hover lift
  // is eased separately because it is not part of that movement.
  const motion = useRef({ out: 0, lift: 0, part: 0, placed: false }).current

  // Tell the camera which plane this album's pages sit on.
  useEffect(() => {
    if (!active) return
    setPlaneZ(pagePlaneZ)
    setActiveX(shelfX)
  }, [active, pagePlaneZ, shelfX, setPlaneZ, setActiveX])

  useMotion((delta) => {
    const g = group.current
    if (!g) return false

    // Each says whether it still has anywhere to go.
    const moving = [
      easing.damp(motion, 'out', active ? 1 : 0, TURN_SMOOTHING, delta),
      easing.damp(motion, 'lift', hovered ? 1 : 0, 0.24, delta),
      easing.damp(motion, 'part', partX, 0.3, delta),
    ].some(Boolean)
    if (!moving && motion.placed) return false
    motion.placed = true

    const { turn, z } = poseFor(motion.out, FORWARD_Z)
    // Hovering tips the album up and turns it partway, far enough to read the
    // front board without committing to picking it up.
    // The lift is what carries a turning album clear of the one beside it, so
    // the last album on the shelf — which has nothing to its right — does not
    // need as much of it.
    const peek = motion.lift * (1 - turn)
    const lift = peek * (isLast ? HOVER_LIFT * 0.45 : HOVER_LIFT)
    g.rotation.y = SHELF_ROTATION + (READING_ROTATION - SHELF_ROTATION) * turn + peek * HOVER_TURN
    g.position.set(
      motion.part + turn * TURNED_X + peek * HOVER_SHIFT_X,
      // Shelved, it stands on its boards; in your hands, its pages are what
      // the camera is centred on.
      lift + SQUARE * (1 - turn),
      SPINE_SEAT + z + peek * HOVER_FORWARD
    )
    return moving
  }, { casts: true })

  return (
    <group
      ref={group}
      position={[0, 0, SPINE_SEAT]}
      onPointerOver={(e) => {
        if (reading || mode === MODES.OPEN || mode === MODES.ZOOM) return
        e.stopPropagation()
        setHoveredAlbum(album.id)
        setHoveredX(shelfX)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        setHoveredAlbum(null)
        setHoveredX(null)
        document.body.style.cursor = ''
      }}
      onClick={(e) => {
        if (mode === MODES.OPEN || mode === MODES.ZOOM) return
        e.stopPropagation()
        document.body.style.cursor = ''
        if (active) useAlbumStore.getState().open()
        else selectAlbum(album.id)
      }}
    >
      {/* One box to point at, whatever the book is made of. */}
      <mesh visible={false} position={[0, 0, -PAGE_WIDTH / 2]}>
        <boxGeometry args={[thickness, PAGE_HEIGHT + SQUARE * 2, PAGE_WIDTH + SQUARE]} />
      </mesh>
      <Album
        planeZ={pagePlaneZ}
        hingeX={shelfX + TURNED_X}
        full={active ? full : null}
        sheetCount={album.sheetCount}
        depth={depth}
        pageDepth={pageDepth}
        colours={colours}
        albumId={album.id}
        active={active}
        language={language}
        cover={cover}
        spineTexture={spineTexture}
      />
    </group>
  )
}
