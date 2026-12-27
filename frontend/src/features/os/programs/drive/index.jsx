import { useEffect, useRef } from 'react'
import { newCabinet } from './cabinet'
import { HIGH, WIDE } from './view'

const LABEL = {
  en: 'Fjord Drive, a driving game. Enter starts, the arrow keys or WASD drive, Escape pauses.',
  no: 'Fjordkjøring, et bilspill. Enter starter, piltastene eller WASD kjører, Escape pauser.',
}

export default function FjordDrive({ active, language }) {
  const frame = useRef(null)
  const canvas = useRef(null)
  const cabinet = useRef(null)

  useEffect(() => {
    const c = newCabinet(canvas.current)
    cabinet.current = c
    if (import.meta.env.DEV) window.fjord = c.tools
    return () => {
      c.close()
      cabinet.current = null
      if (import.meta.env.DEV) delete window.fjord
    }
  }, [])

  useEffect(() => { cabinet.current.set({ active, language }) }, [active, language])
  // So that Enter means this window, and not the icon it was opened from.
  useEffect(() => { if (active) frame.current.focus({ preventScroll: true }) }, [active])

  return (
    <div
      ref={frame} tabIndex={0} role="application" aria-label={LABEL[language] ?? LABEL.en}
      onClick={() => cabinet.current?.go()}
      style={{ position: 'relative', width: '100%', height: '100%', background: '#000', outline: 'none', cursor: 'default' }}
    >
      <canvas
        ref={canvas} width={WIDE} height={HIGH}
        style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'pixelated' }}
      />
    </div>
  )
}
