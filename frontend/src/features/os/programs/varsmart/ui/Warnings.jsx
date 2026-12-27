import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Icon from './Icon'
import NorwayMap from './NorwayMap'
import Warning from './Warning'

export default function Warnings({ warnings, source, onRefresh, refreshed }) {
  const [map, setMap] = useState(false)
  const [sea, setSea] = useState(false)
  const atSea = warnings.filter((w) => w.sea).length
  const shown = sea ? warnings : warnings.filter((w) => !w.sea)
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
            <h1>Warnings in Norway</h1>
            <button type="button" className="vs-glass" aria-label="Refresh warnings" onClick={onRefresh}>
              <span key={refreshed} className={refreshed ? 'vs-spin' : undefined}><Icon name="refresh" size={30} /></span>
            </button>
          </div>
          <button ref={opener} type="button" className="vs-pill" onClick={() => setMap(true)}><Icon name="map" size={44} /> View on map</button>
          {source === 'demo' && <p className="vs-glass vs-calm"><strong>Demo warnings.</strong> The real ones can’t be reached, so these are invented.</p>}
          {shown.map((w) => <Warning key={w.id} warning={w} solid />)}
          {source === 'waiting' && <p className="vs-glass vs-calm">Looking for warnings...</p>}
          {source === 'missing' && <p className="vs-glass vs-calm">The warnings can’t be reached just now. Try again in a while.</p>}
          {source !== 'waiting' && source !== 'missing' && !shown.length && <p className="vs-glass vs-calm">No warnings on land in Norway right now. Mr. Praktisk is a little bored.</p>}
          {atSea > 0 && <button type="button" className="vs-pill" aria-pressed={sea} onClick={() => setSea(!sea)}>{sea ? 'Hide' : 'Show'} {atSea} at sea</button>}
          {source === 'live' && <p className="vs-glass vs-credit">Official warnings for Norway from <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>).</p>}
        </div>
      </div>
      {map && <NorwayMap warnings={shown} onClose={close} />}
    </>
  )
}
