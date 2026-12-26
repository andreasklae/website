import { useEffect } from 'react'
import {
  BOARD, CASE_FRONT_Z, CASE_HEIGHT, CASE_TOP_Y, FLOOR_Y,
} from '../../photography/album3d/lib/room'
import { PHASES, PLACES, useRoom } from '../lib/store'

/**
 * From the middle of the room the bookcase is one thing to point at. This
 * stands in front of it, so the albums do not answer until you are there.
 */
export default function ShelfZone({ left, right }) {
  const active = useRoom((s) => s.phase === PHASES.ROOM && s.place === PLACES.ROOM)
  useEffect(() => () => { document.body.style.cursor = '' }, [active])
  if (!active) return null
  return (
    <mesh
      visible={false}
      position={[(left + right) / 2, (FLOOR_Y + CASE_TOP_Y) / 2, CASE_FRONT_Z + 0.2]}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
      onClick={(e) => { e.stopPropagation(); useRoom.getState().go(PLACES.SHELF) }}
    >
      <boxGeometry args={[right - left + BOARD * 2, CASE_HEIGHT, 0.05]} />
    </mesh>
  )
}
