import { useEffect, useMemo } from 'react'
import { desk } from '../lib/machine'
import { PLACES, useRoom } from '../lib/store'
import { FLOOR_Y } from '../../photography/album3d/lib/room'
import { roomUniforms } from '../../photography/album3d/lib/roomLight'

export default function Desk({ layout, wood }) {
  const geometry = useMemo(desk, [])
  useEffect(() => () => geometry.dispose(), [geometry])

  // The ambient light has to be shut out from under it.
  roomUniforms.uDesk.value.set(layout.left, layout.right, layout.back, layout.front)

  return (
    <mesh
      geometry={geometry} material={wood} castShadow receiveShadow
      position={[layout.left, FLOOR_Y, layout.back]}
      // At the desk the wood is not empty room; close up on the screen it is.
      onClick={() => { if (useRoom.getState().place === PLACES.SCREEN) useRoom.getState().back() }}
    />
  )
}
