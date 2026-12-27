import { useState } from 'react'
import { dateTime } from '../format'
import Icon from './Icon'

/** One warning, folded up until asked for. */
export default function Warning({ warning, near, solid, startOpen = false }) {
  const [open, setOpen] = useState(startOpen)
  const { level, title, place, km, from, to, text, advice } = warning
  return (
    <article className={solid ? `vs-warning vs-solid vs-${level}` : 'vs-warning vs-glass'}>
      <button type="button" className="vs-warning-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={`vs-triangle vs-${level}`}><Icon name="warningLine" size={38} /></span>
        <strong>{level[0].toUpperCase() + level.slice(1)} warning</strong>
        <span className="vs-turn"><Icon name="expand" size={30} /></span>
      </button>
      {open ? (
        <div className="vs-warning-body">
          <h3>{title}, {place.name}</h3>
          {near && <p className="vs-bold">{km} km from {near}</p>}
          <p className="vs-bold">From {dateTime(from * 3_600_000)} to {dateTime(to * 3_600_000)}</p>
          <p>{advice} {text}</p>
        </div>
      ) : (
        <p className="vs-warning-short">{title}, {place.name}</p>
      )}
    </article>
  )
}
