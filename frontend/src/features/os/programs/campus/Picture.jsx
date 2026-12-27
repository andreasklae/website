import { useCallback, useEffect, useRef, useState } from 'react'
import { hex, tint } from './color.js'

/** Ten pictures a second, and only for a while after the pointer last moved. */
const BEAT = 100
const WHILE = 3000

export const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Lifts one thing out of the picture: a little brighter, with a light edge. */
function lift({ w, id }, frame, n) {
  const [sun, edge] = [[1.13, 1.11, 1.04], hex('#fffbe6')]
  for (let i = 0; i < id.length; i++) {
    if (id[i] === n) frame[i] = tint(frame[i], sun)
    else if ((i % w && id[i - 1] === n) || ((i + 1) % w && id[i + 1] === n) || id[i - w] === n || id[i + w] === n) frame[i] = edge
  }
}

const percent = ([x, y, w, h], [ox, oy, ow, oh]) => ({
  left: `${(x - ox) / ow * 100}%`, top: `${(y - oy) / oh * 100}%`, width: `${w / ow * 100}%`, height: `${h / oh * 100}%`,
})

/**
 * A scene, and real buttons laid over the things in it.
 * `spots`: [{ key, n, area, label, onClick, tip, plate, text }], where n is the thing's number in the scene.
 * `from` is the key of the spot one comes back to, so that the keyboard goes on from there.
 */
export default function Picture({ scene, spots, active, from, children }) {
  const canvas = useRef(null)
  const engine = useRef(null)
  const back = useRef(null)
  const [hot, setHot] = useState(null)

  useEffect(() => {
    const ctx = canvas.current.getContext('2d')
    const image = ctx.createImageData(scene.w, scene.h)
    const frame = new Uint32Array(image.data.buffer)
    let [t, timer, until, lit] = [0, 0, 0, 0]
    const paint = () => {
      frame.set(scene.px)
      scene.life?.(t, frame)
      if (lit) lift(scene, frame, lit)
      ctx.putImageData(image, 0, 0)
    }
    const rest = () => { clearInterval(timer); timer = 0 }
    const beat = () => {
      if (performance.now() > until) { rest(); return }
      t += BEAT / 1000
      paint()
    }
    engine.current = {
      rest,
      light(n) { if (n !== lit) { lit = n; paint() } },
      stir() {
        if (!scene.life || calm()) return
        until = performance.now() + WHILE
        if (!timer) timer = setInterval(beat, BEAT)
      },
    }
    paint()
    return rest
  }, [scene])

  useEffect(() => {
    if (active) engine.current.stir()
    else engine.current.rest()
  }, [active, scene])
  useEffect(() => { engine.current.light(hot ?? 0) }, [hot, scene])
  useEffect(() => { back.current?.focus({ preventScroll: true }) }, [])

  const stir = useCallback(() => { if (active) engine.current.stir() }, [active])
  const all = [0, 0, scene.w, scene.h]
  return (
    <div className="cam-stage">
      <div className="cam-picture" onPointerMove={stir}>
        <canvas ref={canvas} width={scene.w} height={scene.h} aria-hidden="true" />
        {spots.map((s) => (
          <button
            key={s.key} ref={s.key === from ? back : null} type="button" className="cam-spot" style={percent(s.area, all)}
            aria-label={s.label} onClick={s.onClick}
            onPointerEnter={() => setHot(s.n)} onPointerLeave={() => setHot(null)}
            onFocus={(e) => { if (e.target.matches(':focus-visible')) setHot(s.n) }} onBlur={() => setHot(null)}
          >
            {s.plate && <span className="cam-plate" style={percent(s.plate, s.area)}>{s.text}</span>}
            {s.tip && hot === s.n && <span className="cam-tip">{s.tip}</span>}
          </button>
        ))}
        {children}
      </div>
    </div>
  )
}
