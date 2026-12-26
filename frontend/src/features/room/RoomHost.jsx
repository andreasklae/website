import { Component, Suspense, lazy, useEffect, useState } from 'react'
import { useLanguage } from '../../contexts/LanguageContext'
import { loadRoom, useRoomAvailable } from './lib/available'
import { PHASES, choseRoom, useRoom } from './lib/store'

// three.js and the scene are most of the bundle, and a visitor who stays on the
// flat website never fetches them.
const RoomCanvas = lazy(loadRoom)

/** How long the room is kept after leaving it, in case of coming straight back. */
const KEEP_MS = 60_000

/** If the room cannot be built, the website is still there. */
class Fallback extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) {
    console.warn('[room] could not be shown; staying on the flat page', error)
    useRoom.getState().fail()
  }
  render() { return this.state.failed ? null : this.props.children }
}

export default function RoomHost() {
  const { getText, language } = useLanguage()
  const available = useRoomAvailable()
  const phase = useRoom((s) => s.phase)
  const flat = phase === PHASES.FLAT
  const [kept, setKept] = useState(false)

  // Whoever was in the room last time comes back to it.
  useEffect(() => { if (available && choseRoom()) useRoom.getState().enter() }, [available])

  useEffect(() => {
    if (!flat) { setKept(true); return undefined }
    const t = setTimeout(() => setKept(false), KEEP_MS)
    return () => clearTimeout(t)
  }, [flat])

  if (flat && !kept) return null
  return (
    <Fallback>
      <Suspense fallback={null}>
        <RoomCanvas language={language} getText={getText} />
      </Suspense>
    </Fallback>
  )
}
