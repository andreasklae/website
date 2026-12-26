import { useEffect, useState } from 'react'
import { supportsWebGL } from '../../photography/album3d/supportsWebGL'

const DESKTOP = '(min-width: 1024px) and (hover: hover) and (pointer: fine)'

/** The room is for a computer with a mouse, for now. */
export function useRoomAvailable() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const query = window.matchMedia(DESKTOP)
    const check = () => setOk(query.matches && supportsWebGL())
    check()
    query.addEventListener('change', check)
    return () => query.removeEventListener('change', check)
  }, [])
  return ok
}

/** Fetches the room's code. Asked for when the switch is pointed at. */
export const loadRoom = () => import('../RoomCanvas')
