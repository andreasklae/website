import { useState } from 'react'
import { MAP_SIZE, OUTLINE, project } from '../map'
import Icon from './Icon'
import Warning from './Warning'

const COLOURS = { yellow: '#f6f21d', orange: '#f59a23', red: '#e5231b' }

/** A ragged patch around a place, like the forecast areas of the original's map. */
const patch = ([x, y], size) => [1, 0.8, 1.15, 0.85, 1.1, 0.75, 1.05, 0.9]
  .map((r, i) => `${(x + size * r * Math.cos((i * Math.PI) / 4)).toFixed(1)},${(y + size * r * Math.sin((i * Math.PI) / 4)).toFixed(1)}`)
  .join(' ')

/** Where Longyearbyen is drawn: Svalbard lies far off the sheet, so it gets a box of its own. */
const SVALBARD = [45, 45]

const keyOf = (w) => (w.rings ? w.id : w.place.id)

/** An area as a path, and how much of the map it takes up. */
function drawn(w) {
  if (!w.rings) return { d: `M${patch(w.place.id === 'longyearbyen' ? SVALBARD : project(w.place), 19).replaceAll(' ', 'L')}Z`, size: 0 }
  const north = w.rings.flat().every(([, lat]) => lat > 74)
  if (north) return { d: `M${patch(SVALBARD, 22).replaceAll(' ', 'L')}Z`, size: 0 }
  const points = w.rings.map((ring) => ring.map(([lon, lat]) => project({ lat, lon })))
  const [xs, ys] = [0, 1].map((k) => points.flat().map((p) => p[k]))
  return {
    d: points.map((ring) => `M${ring.map((p) => p.join(' ')).join('L')}Z`).join(''),
    size: (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)),
  }
}

export default function NorwayMap({ warnings, onClose }) {
  const [chosen, setChosen] = useState(null)
  // Demo warnings have a place: one patch for each, in the colour of its worst (they come worst first).
  // Real ones have the areas they cover, the widest at the back so that all of them can be reached.
  const areas = warnings
    .filter((w, i) => w.rings || warnings.findIndex((o) => o.place?.id === w.place.id) === i)
    .map((w) => ({ w, key: keyOf(w), ...drawn(w) }))
    .sort((p, q) => q.size - p.size)
  const here = warnings.filter((w) => keyOf(w) === chosen)
  return (
    <div className="vs-overlay vs-mapview" role="dialog" aria-label="Warnings on a map" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }}>
      <div className="vs-map">
        <svg viewBox={`0 0 ${MAP_SIZE.join(' ')}`} preserveAspectRatio="xMidYMid meet">
          <path d={OUTLINE} fill="#bfe3c0" stroke="#4d7d5a" strokeWidth="1" strokeLinejoin="round" />
          <rect x="8" y="8" width="74" height="74" rx="6" fill="none" stroke="#4d7d5a" strokeDasharray="3 3" />
          <path d="M26 30l14-8 14 6-4 12 10 8-12 18-8-10-12-4z" fill="#bfe3c0" stroke="#4d7d5a" />
          <g fontSize="9" textAnchor="middle" fill="#1d3b27"><text x="45" y="78">Svalbard</text><text x="98" y="291">Oslo</text></g>
          <circle cx={project({ lat: 59.91, lon: 10.75 })[0]} cy={project({ lat: 59.91, lon: 10.75 })[1]} r="2" />
          {areas.map(({ w, key, d }) => {
            const select = () => setChosen(key)
            return (
              <path
                key={key} className="vs-area" d={d} fillRule="evenodd"
                fill={COLOURS[w.level]} fillOpacity={key === chosen ? 0.9 : 0.6} stroke="#000" strokeWidth={key === chosen ? 2.2 : 0.8} strokeLinejoin="round"
                role="button" tabIndex="0" aria-label={`${w.area}: ${w.title}`} onClick={select}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select() } }}
              />
            )
          })}
        </svg>
        <div className="vs-map-cards">
          {here.map((w) => <Warning key={w.id} warning={w} solid startOpen={here.length === 1} />)}
          {!chosen && <p>{areas.length ? 'Tap a coloured area to read the warning.' : 'No warnings in the country right now.'}</p>}
        </div>
      </div>
      <button type="button" className="vs-shut" aria-label="Close the map" autoFocus onClick={onClose}><Icon name="close" size={30} /></button>
    </div>
  )
}
