import { useEffect, useMemo, useRef } from 'react'
import { STOPS, newJourney } from './landscape.js'

const LASTS = 2500

/** The train ride. It is over after two and a half seconds, or at the first click or key. */
export default function Journey({ homeward, active, onArrive }) {
  const canvas = useRef(null)
  const line = useRef(null)
  const arrive = useRef(onArrive)
  const ride = useMemo(() => newJourney(homeward), [homeward])
  const stops = homeward ? [...STOPS].reverse() : STOPS
  useEffect(() => { arrive.current = onArrive })

  useEffect(() => {
    // Nothing runs in a window that has been left: the train is simply there.
    if (!active) { arrive.current(); return undefined }
    const ctx = canvas.current.getContext('2d')
    const image = ctx.createImageData(ride.w, ride.h)
    const frame = new Uint32Array(image.data.buffer)
    const start = performance.now()
    let request = 0
    const draw = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / LASTS))
      ride.draw(k, frame)
      ctx.putImageData(image, 0, 0)
      const passed = Math.floor(k * (STOPS.length - 1) + 0.25)
      Array.from(line.current.children).forEach((li, i) => li.classList.toggle('is-passed', i <= passed))
      if (k < 1) request = requestAnimationFrame(draw)
      else arrive.current()
    }
    draw(start)
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Shift') return
      e.preventDefault()
      arrive.current()
    }
    window.addEventListener('keydown', key)
    return () => { cancelAnimationFrame(request); window.removeEventListener('keydown', key) }
  }, [active, ride])

  return (
    <div className="cam-stage">
      <div className="cam-picture">
        <canvas ref={canvas} width={ride.w} height={ride.h} aria-hidden="true" />
        <ol ref={line} className="cam-line">{stops.map((s) => <li key={s}>{s}</li>)}</ol>
        <button type="button" className="cam-skip" aria-label={`On the train to ${homeward ? 'the campus' : 'Berlin'}. Skip the journey.`} onClick={onArrive}>
          <span>Click to skip</span>
        </button>
      </div>
    </div>
  )
}
