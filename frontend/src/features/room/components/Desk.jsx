import { useEffect, useMemo } from 'react'
import { desk } from '../lib/machine'
import { FLOOR_Y } from '../../photography/album3d/lib/room'

export default function Desk({ layout, wood }) {
  const geometry = useMemo(desk, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} material={wood} castShadow receiveShadow
      position={[layout.left, FLOOR_Y, layout.back]} />
  )
}
