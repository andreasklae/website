import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Icon from './Icon'
import NorwayMap from './NorwayMap'
import Warning from './Warning'

export default function Warnings({ warnings, onRefresh, refreshed }) {
  const [map, setMap] = useState(false)
  const opener = useRef(null)
  const close = () => {
    flushSync(() => setMap(false))
    opener.current.focus({ preventScroll: true })
  }
  return (
    <>
      <div className="vs-screen" inert={map}>
        <div className="vs-stack">
          <div className="vs-title">
            <h1>All warnings</h1>
            <button type="button" className="vs-glass" aria-label="Refresh warnings" onClick={onRefresh}>
              <span key={refreshed} className={refreshed ? 'vs-spin' : undefined}><Icon name="refresh" size={30} /></span>
            </button>
          </div>
          <button ref={opener} type="button" className="vs-pill" onClick={() => setMap(true)}><Icon name="map" size={44} /> View on map</button>
          {warnings.map((w) => <Warning key={w.id} warning={w} solid />)}
          {!warnings.length && <p className="vs-glass vs-calm">No warnings anywhere right now. Mr. Praktisk is a little bored.</p>}
        </div>
      </div>
      {map && <NorwayMap warnings={warnings} onClose={close} />}
    </>
  )
}
