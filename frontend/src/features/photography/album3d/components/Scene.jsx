import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { LAMPS, lampLevel } from '../lib/lampLevel'
import Moonlight from './Moonlight'
import Furnishing from './Furnishing'
import Resolution from './Resolution'
import WarmUp from './WarmUp'
import Shelf, { useShelfLayout } from './Shelf'
import Room, { SLIDE_ROOM } from './Room'
import Lamp, { shelfLamp } from './Lamp'
import CameraRig from './CameraRig'
import { useAlbumStore } from '../lib/store'
import { lampX } from '../lib/lampPose'
import Computer from '../../../room/components/Computer'
import Desk from '../../../room/components/Desk'
import Ready from '../../../room/components/Ready'
import DeskLamp from '../../../room/components/DeskLamp'
import LampLight from '../../../room/components/LampLight'
import Zone from '../../../room/components/Zone'
import Bottle from '../../../room/components/Bottle'
import Cards from '../../../room/components/Cards'
import Folder from '../../../room/components/Folder'
import Hand from '../../../room/components/Hand'
import Medal from '../../../room/components/Medal'
import Pentax from '../../../room/components/Pentax'
import Thesis from '../../../room/components/Thesis'
import { deskLamp } from '../../../room/lib/bankersLamp'
import { DESK, deskLayout, deskShot, roomShot } from '../../../room/lib/desk'
import { PLACES } from '../../../room/lib/store'
import { BESIDE, BOARD, CASE_BACK_Z, CASE_FRONT_Z, CASE_TOP_Y, FLOOR_Y } from '../lib/room'
import DevStill from './DevStill'

/**
 * The light bouncing around the room, which is most of what actually lights it.
 *
 * A point light falls off with the square of the distance, so one bulb can
 * model the half-metre around itself and nothing else: at three metres it is a
 * ninth as strong, and the room went from a couple of metres across to nearly
 * eight. Turning the bulb up cannot fix that — it would blow out the books
 * long before it reached the far wall — because the missing light is not
 * direct light at all. It is everything that has already hit a surface once.
 *
 * So this comes up with the lamp and goes down with it, and the bulb keeps
 * doing the modelling nearby.
 */
const FILL = 0.55
const FILL_SKY = 0.75
/** The desk lamp looks down, and sends less of its light round the room. */
const FROM_DESK = 0.72

function RoomFill() {
  const fill = useRef()
  const sky = useRef()

  useFrame(() => {
    const t = lampLevel.value * (lampLevel.which === LAMPS.DESK ? FROM_DESK : 1)
    if (fill.current) fill.current.intensity = t * FILL
    if (sky.current) sky.current.intensity = t * FILL_SKY
  })

  return (
    <>
      <ambientLight ref={fill} color="#ffd2a6" intensity={0} />
      {/* Warm off the lit ceiling above, and off the parquet below. */}
      <hemisphereLight ref={sky} args={['#ffd8ad', '#86694a', 0]} />
    </>
  )
}

export default function Scene({ shelf, album, language, pathname, host }) {
  const layout = useShelfLayout(shelf)
  const booksLeft = layout.length ? layout[0].x - layout[0].thickness / 2 : -0.5
  const booksRight = layout.length
    ? layout[layout.length - 1].x + layout[layout.length - 1].thickness / 2
    : 0.5
  // The camera frames the bay, not just the books: the empty half of the shelf
  // is where the row goes when one is picked out, and it should be in shot.
  const shelfWidth = booksRight - booksLeft + SLIDE_ROOM
  const activeId = useAlbumStore((s) => s.activeId)
  const hoveredId = useAlbumStore((s) => s.hoveredAlbum)
  const slot = layout.find((a) => a.id === activeId)

  const desk = useMemo(() => deskLayout(booksRight), [booksRight])
  const shots = useMemo(() => ({
    room: roomShot(booksLeft, booksRight), desk: deskShot(desk),
  }), [booksLeft, booksRight, desk])
  const lamps = useMemo(() => ({
    [LAMPS.SHELF]: shelfLamp(lampX(booksRight, SLIDE_ROOM)), [LAMPS.DESK]: deskLamp(desk.lamp),
  }), [booksRight, desk])
  const zones = useMemo(() => ({
    shelf: [
      [booksLeft - 0.02 - BOARD, FLOOR_Y, CASE_BACK_Z],
      [booksRight + SLIDE_ROOM + BOARD, CASE_TOP_Y, CASE_FRONT_Z + 0.2],
    ],
    desk: [[desk.left, FLOOR_Y, desk.back], [desk.right, DESK.top + 2.3, desk.front]],
  }), [booksLeft, booksRight, desk])

  return (
    <>
      <CameraRig shelfWidth={shelfWidth} shots={shots} screen={desk.screen} host={host} />
      {new URLSearchParams(location.search).has('still') && <DevStill />}

      <Resolution />

      {/* Enough of the night to find your way by, and no more. */}
      <ambientLight intensity={0.3} color="#7f95b8" />
      <hemisphereLight args={['#8ea3c0', '#2c2a2e', 0.42]} />
      <Moonlight />
      <RoomFill />
      {/* Before the lamps, which show how brightly it burns. */}
      <LampLight lamps={lamps} />
      {/* Clear of the case's right-hand upright, so it hangs beside the
          bookcase rather than in front of it. */}
      <Lamp x={lampX(booksRight, SLIDE_ROOM)} />

      <Suspense fallback={null}>
        <WarmUp />
        <Room booksLeft={booksLeft} booksRight={booksRight}
          furniture={(wood) => (
            <>
              <Desk layout={desk} wood={wood} />
              <Bottle x={booksRight + BESIDE.bottle} wood={wood} />
            </>
          )} />
        <Medal x={booksRight + BESIDE.medal} />
        <Pentax x={booksRight + BESIDE.camera} />
        <Folder place={desk.folder} language={language} />
        <Thesis place={desk.thesis} />
        <Cards place={desk.cards} language={language} />
        <Hand />
        <Computer layout={desk} pathname={pathname} />
        <DeskLamp foot={desk.lamp} />
        <Zone place={PLACES.SHELF} box={zones.shelf} />
        <Zone place={PLACES.DESK} box={zones.desk} />
        <Ready when={shelf.length > 0} />
        <Furnishing left={booksLeft - 0.02} right={booksRight + SLIDE_ROOM} />
        {/*
          The row does not move. Sliding the shelf to bring an album to the
          middle also slid it relative to the bookcase it is standing in, which
          reads as the whole case shifting; the camera goes to the album
          instead.
        */}
        <Shelf
            layout={layout}
            language={language}
            activeId={activeId}
            hoveredId={hoveredId}
            full={album}
          />
      </Suspense>
    </>
  )
}
