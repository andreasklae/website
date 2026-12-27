import { useState } from 'react'
import Icon from './Icon'

/** Icons as they stand on the desktop or in a folder: one click marks one, two open it. */
export default function Icons({ programs, onOpen, className = '' }) {
  const [selected, setSelected] = useState(null)
  return (
    <div className={`kos-icons ${className}`} onPointerDown={(e) => { if (e.target === e.currentTarget) setSelected(null) }}>
      {programs.map((p) => (
        <button
          key={p.id} type="button" className={`kos-icon ${selected === p.id ? 'is-selected' : ''}`}
          onPointerDown={() => setSelected(p.id)} onFocus={() => setSelected(p.id)}
          onDoubleClick={() => onOpen(p)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onOpen(p) } }}
        >
          <span className="kos-icon-image"><Icon name={p.icon ?? p.id} type={p.type} size={40} /></span>
          <span className="kos-icon-name">{p.title}</span>
        </button>
      ))}
    </div>
  )
}
