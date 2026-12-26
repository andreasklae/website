import { useEffect } from 'react'
import { BROWSER, PHASES, PLACES, useRoom } from '../lib/store'
import { cursor, onBrowser } from '../lib/pointing'

/**
 * A place you can walk to, as one thing to point at. The box stands round all
 * of it, in front of whatever is inside, so that nothing in there answers until
 * you are there.
 */
export default function Zone({ place, box: [min, max] }) {
  const away = useRoom((s) => s.phase === PHASES.ROOM && s.place !== place
    // From the screen the desk is behind you, not somewhere to go to.
    && !(place === PLACES.DESK && s.place === PLACES.SCREEN))
  const { point, go, leave } = useRoom.getState()
  useEffect(() => () => { cursor(false); point(null) }, [away, point])
  if (!away) return null

  /** From across the room the browser is the way out, as the message says. */
  const leaving = (e) => useRoom.getState().place === PLACES.ROOM && onBrowser(e)
  return (
    <mesh
      visible={false}
      position={min.map((v, i) => (v + max[i]) / 2)}
      onPointerMove={(e) => {
        e.stopPropagation()
        cursor(true)
        point(leaving(e) ? BROWSER : place)
      }}
      onPointerOut={() => { cursor(false); point(null) }}
      onClick={(e) => {
        e.stopPropagation()
        cursor(false)
        if (leaving(e)) leave()
        else go(place)
      }}
    >
      <boxGeometry args={min.map((v, i) => max[i] - v)} />
    </mesh>
  )
}
