import { useEffect, useRef, useState } from 'react'
import { MODES, useAlbumStore } from '../../photography/album3d/lib/store'
import { BROWSER, PHASES, PLACES, useRoom } from '../lib/store'
import { THINGS } from '../lib/things'

const SHOWN_MS = 6000

/**
 * Says what to do: for a moment on arriving, on coming close to the screen
 * and whenever Esc has nowhere left to go, and for as long as the browser is
 * being pointed at. Pointing at a thing says what it is.
 */
export default function Message({ getText }) {
  const hint = useRoom((s) => s.hint)
  const phase = useRoom((s) => s.phase)
  const place = useRoom((s) => s.place)
  const pointing = useRoom((s) => s.over === BROWSER)
  const thing = useRoom((s) => (s.held ? null : THINGS[s.over]))
  const albumOut = useAlbumStore((s) => s.mode !== MODES.SHELF)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!hint) return undefined
    setShown(true)
    const t = setTimeout(() => setShown(false), SHOWN_MS)
    return () => clearTimeout(t)
  }, [hint])

  const here = phase === PHASES.ROOM && (place === PLACES.ROOM || place === PLACES.SCREEN)
  const visible = !albumOut && phase === PHASES.ROOM && (Boolean(thing) || (here && (shown || pointing)))
  // Kept while it fades, so it does not change on the way out.
  const last = useRef(null)
  if (visible) {
    last.current = thing ? thing.name : place === PLACES.SCREEN
      ? { en: 'Click the browser to go back into the website', no: 'Klikk på nettleseren for å gå tilbake til nettsiden' }
      : { en: 'Click the shelf or the desk. The computer takes you back to the website', no: 'Klikk på hylla eller skrivebordet. Datamaskinen tar deg tilbake til nettsiden' }
  }
  return (
    <p
      role="status"
      className={`pointer-events-none absolute inset-x-0 bottom-8 text-center font-serif text-base italic tracking-wide text-[#f2e4cb] transition-opacity duration-700 ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      {last.current && (
        <span className="rounded-full bg-[#17120d]/70 px-5 py-2">{getText(last.current)}</span>
      )}
    </p>
  )
}
