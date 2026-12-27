import { useEffect, useRef } from 'react'
import { H, W } from './game.js'
import { createRunner, KEYS } from './runner.js'
import { TEXT } from './text.js'

const FILL = { position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#000', outline: 'none' }
// Contain letterboxes it in any window without anything having to be measured.
const PICTURE = { display: 'block', width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'pixelated' }

export default function Game({ active, language }) {
  const root = useRef(null)
  const canvas = useRef(null)
  const runner = useRef(null)

  useEffect(() => {
    runner.current = createRunner(canvas.current)
    return () => { runner.current.destroy(); runner.current = null }
  }, [])
  useEffect(() => { runner.current.setLanguage(language) }, [language])

  useEffect(() => {
    const game = runner.current
    game.setActive(active)
    if (!active) return undefined
    // Takes focus off whatever opened the window, or space would press that again.
    root.current.focus({ preventScroll: true })
    const down = (e) => {
      if (!KEYS[e.code] || e.metaKey || e.ctrlKey || e.altKey) return
      // Someone tabbed to a button means that button.
      if (KEYS[e.code] === 'go' && e.target.closest?.('button, a, input, textarea, select')) return
      e.preventDefault()
      game.keyDown(e.code, e.repeat)
    }
    const up = (e) => game.keyUp(e.code)
    // Looking away pauses, the same as picking another window.
    const away = () => game.pause()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', away)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', away)
      game.release()
    }
  }, [active])

  return (
    <div ref={root} tabIndex={-1} style={FILL} onClick={() => { root.current.focus({ preventScroll: true }); runner.current.press('go') }}>
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={(TEXT[language] ?? TEXT.en).label} style={PICTURE} />
    </div>
  )
}
