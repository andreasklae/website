import { useEffect, useMemo } from 'react'
import {
  BoxGeometry, DataTexture, MeshStandardMaterial, SRGBColorSpace, Vector2,
} from 'three'
import {
  normalFromCanvas, paintHerringbone, paintPlaster, roughnessFromCanvas, seedFrom,
} from '../lib/material'
import {
  CASE_BACK_Z, CEILING_HEIGHT, CEILING_Y, FLOOR_Y, METRE, ROOM_DEPTH, SHELF_FLOOR_Y,
  SLIDE_ROOM, WALL_Z,
} from '../lib/room'
import { bookcase, skirting } from '../lib/joinery'
import { prefersReducedMotion, useMotion } from '../lib/motion'
import { inRoom, roomUniforms } from '../lib/roomLight'
import { useTimber } from '../lib/useTimber'
import { painted, weaveNormal, wrapped } from '../lib/surfaces'
import { useWall } from '../lib/verdure/useWall'
import { REPEAT, papering, roomWidth } from '../lib/wallPanel'

export { SHELF_FLOOR_Y, SLIDE_ROOM }

const box = new BoxGeometry(1, 1, 1)

/** How much floor one tile of parquet covers. */
const PARQUET_TILE = 3 * METRE

/**
 * A material with relief, not just a picture of one.
 *
 * A colour map on its own is what makes a surface read as plastic: every
 * square millimetre of a board shades identically under a point light, so the
 * grain looks printed on rather than cut in, and one roughness number lets the
 * highlight slide over the whole thing in a single piece. Differencing the
 * painted luminance gives a normal map, and remapping it gives a roughness
 * map, so the lamp breaks up across the grain the way it does on real timber.
 */
function useSurface({ seed, colour, repeat, paint, roughness = [0.5, 0.9], relief = 1.4, size = [1024, 1024] }) {
  const material = useMemo(() => {
    const canvas = painted(size[0], size[1], (ctx, w, h) => paint(ctx, w, h, colour, seedFrom(seed)))
    const map = wrapped(canvas, repeat, { srgb: true })
    const normalMap = wrapped(normalFromCanvas(canvas, relief), repeat)
    const roughnessMap = wrapped(roughnessFromCanvas(canvas, roughness[0], roughness[1]), repeat)
    return inRoom(new MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new Vector2(1, 1),
      roughnessMap,
      roughness: 1,
      metalness: 0,
    }))
  }, [seed, colour, repeat[0], repeat[1], paint, roughness[0], roughness[1], relief, size[0], size[1]])

  useEffect(() => () => {
    material.map?.dispose()
    material.normalMap?.dispose()
    material.roughnessMap?.dispose()
    material.dispose()
  }, [material])

  return material
}

/**
 * The verdure on the walls, floor to ceiling and all the way round.
 *
 * It is drawn in code, off the main thread, while the lamp is still coming on:
 * see lib/verdure. It fades in over the plaster when it is ready, and the room
 * does not wait for it.
 *
 * Its relief is the weave, not the picture: embossing the colours would emboss
 * the trees and the sky along with them.
 */
function Tapestry({ midX, width }) {
  const map = useWall()
  const geometry = useMemo(() => papering(midX, width), [midX, width])
  useEffect(() => () => geometry.dispose(), [geometry])

  // Made at once, with a speck for a picture, and see-through for good: either
  // to make it when the wall arrives or to turn it solid once it has faded in
  // has the graphics card build it anew, which stopped the room for a third of
  // a second in the middle of the way in.
  const [material, speck] = useMemo(() => {
    const dot = new DataTexture(new Uint8Array([128, 118, 100, 255]), 1, 1)
    dot.colorSpace = SRGBColorSpace
    dot.needsUpdate = true
    return [inRoom(new MeshStandardMaterial({
      map: dot,
      normalMap: weaveNormal([REPEAT * 5.5, CEILING_HEIGHT * 5.5]),
      normalScale: new Vector2(0.28, 0.28),
      roughness: 0.94,
      metalness: 0,
      transparent: true,
      opacity: 0,
    })), dot]
  }, [])
  material.map = map ?? speck
  useEffect(() => () => { material.dispose(); speck.dispose() }, [material, speck])

  useMotion((delta) => {
    if (!map || material.opacity === 1) return false
    material.opacity = prefersReducedMotion() ? 1 : Math.min(1, material.opacity + delta / 0.9)
    return true
  })

  // The finer wall takes the coarse one's place without fading in again.
  return <mesh geometry={geometry} material={material} receiveShadow />
}

/**
 * The bookcase and the room it stands in.
 *
 * Everything is at one scale, set by how big a photograph album actually is —
 * see lib/room.js. The case stands on the floor with its album bay at reading
 * height, under a two-and-a-half metre ceiling, rather than floating in a box
 * sized to whatever happened to be in frame.
 */
export default function Room({ booksLeft, booksRight, furniture }) {
  const interiorLeft = booksLeft - 0.02
  const interiorRight = booksRight + SLIDE_ROOM
  const interiorW = interiorRight - interiorLeft
  const midX = (interiorLeft + interiorRight) / 2

  // The ambient light needs to know where the case is, to be shut out of it.
  roomUniforms.uCaseX.value.set(interiorLeft, interiorRight)

  const ROOM_W = roomWidth(interiorW)
  const roomMidZ = CASE_BACK_Z + ROOM_DEPTH / 2
  const wallH = CEILING_Y - FLOOR_Y
  const wallMidY = (FLOOR_Y + CEILING_Y) / 2

  // Sizes are kept as small as each surface can stand: deriving relief means
  // walking every pixel of every map in JS, and that is paid on the main
  // thread while the page is coming up.
  const oak = useTimber()
  const wall = useSurface({
    seed: 'wall', colour: '#6d6455', repeat: [6, 3], paint: paintPlaster,
    relief: 1.1, roughness: [0.8, 0.99], size: [512, 512],
  })
  // Whitewashed, and flat: a ceiling is the one surface in a room with nothing
  // going on, and it is what tells you the room has a top at all.
  const ceiling = useMemo(() => {
    const m = inRoom(wall.clone())
    m.map = null
    m.color.set('#ddd8ce')
    return m
  }, [wall])
  const paint = useMemo(() => inRoom(new MeshStandardMaterial({ color: '#8d8371', roughness: 0.55 })), [])
  // Varnished parquet, so the lamp finds it. The tile is square because the
  // pattern only wraps when both its periods divide the canvas exactly.
  const floor = useSurface({
    seed: 'floor', colour: '#7a5330', repeat: [ROOM_W / PARQUET_TILE, ROOM_DEPTH / PARQUET_TILE],
    paint: paintHerringbone, relief: 1.3, roughness: [0.26, 0.55], size: [1024, 1024],
  })

  const joinery = useMemo(() => bookcase(interiorLeft, interiorRight), [interiorLeft, interiorRight])
  const boards = useMemo(() => skirting(midX, ROOM_W), [midX, ROOM_W])
  useEffect(() => () => joinery.dispose(), [joinery])
  useEffect(() => () => boards.dispose(), [boards])
  useEffect(() => () => { ceiling.dispose(); paint.dispose() }, [ceiling, paint])

  return (
    <group>
      {/* --- the room ------------------------------------------------------ */}
      <mesh geometry={box} material={wall} receiveShadow
        position={[midX, wallMidY, WALL_Z]}
        scale={[ROOM_W, wallH, 0.12]} />
      <mesh geometry={box} material={wall} receiveShadow
        position={[midX - ROOM_W / 2, wallMidY, roomMidZ]}
        scale={[0.12, wallH, ROOM_DEPTH]} />
      <mesh geometry={box} material={wall} receiveShadow
        position={[midX + ROOM_W / 2, wallMidY, roomMidZ]}
        scale={[0.12, wallH, ROOM_DEPTH]} />
      <mesh geometry={box} material={floor} receiveShadow
        position={[midX, FLOOR_Y - 0.05, roomMidZ]}
        scale={[ROOM_W, 0.1, ROOM_DEPTH]} />
      <mesh geometry={box} material={ceiling}
        position={[midX, CEILING_Y + 0.05, roomMidZ]}
        scale={[ROOM_W, 0.1, ROOM_DEPTH]} />
      <mesh geometry={boards} material={paint} receiveShadow />

      <Tapestry midX={midX} width={ROOM_W} />

      {/* The whole bookcase is one mesh: it never moves, so it is one draw. */}
      <mesh geometry={joinery} material={oak} castShadow receiveShadow
        // A click on it is not a click on empty room, which would step back.
        onClick={() => {}} />
      {furniture?.(oak)}
    </group>
  )
}
