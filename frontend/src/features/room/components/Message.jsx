import { useEffect, useState } from 'react'
import { PHASES, useRoom } from '../lib/store'

const SHOWN_MS = 6000

/** Says how to get out, for a moment, on arriving and whenever Esc has nowhere left to go. */
export default function Message({ getText }) {
  const hint = useRoom((s) => s.hint)
  const phase = useRoom((s) => s.phase)
  const place = useRoom((s) => s.place)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!hint) return undefined
    setShown(true)
    const t = setTimeout(() => setShown(false), SHOWN_MS)
    return () => clearTimeout(t)
  }, [hint])

  const visible = shown && phase === PHASES.ROOM && place === 'room'
  return (
    <p
      role="status"
      className={`pointer-events-none absolute inset-x-0 bottom-12 text-center font-serif text-base italic tracking-wide text-[#f2e4cb] transition-opacity duration-700 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)] ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      {hint > 0 && getText({
        en: 'Click the browser on the computer to go back',
        no: 'Klikk på nettleseren på datamaskinen for å gå tilbake',
      })}
    </p>
  )
}
