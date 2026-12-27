import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BROWSER, DESKTOP_ICONS, programOf } from '../lib/programs'
import { activeOf, useWindows } from '../lib/windows'
import { DESKTOP } from '../lib/screen'
import { SHRINK_MS, shrink, shrinkCss, taskRect } from '../lib/shrink'
import Icon from './Icon'
import Icons from './Icons'
import ProjectWindow from './ProjectWindow'
import '../os.css'

function Folder({ programs, onOpen }) {
  return (
    <div className="kos-folder">
      <Icons programs={programs} onOpen={onOpen} />
      <p>{programs.length} objects</p>
    </div>
  )
}

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Draws a window down to its button in the bar when it is put away, and up again. Says when it is out of sight. */
function useShrinking(frame, win) {
  const [gone, setGone] = useState(win.minimized)
  const before = useRef(win.minimized)
  useLayoutEffect(() => {
    if (before.current === win.minimized) return undefined
    before.current = win.minimized
    setGone(false)
    const el = frame.current
    const task = el.closest('.kos').querySelector(`[data-task="${win.id}"]`)
    if (still() || !task) { setGone(win.minimized); return undefined }
    // Measured from the window's own numbers: until it is drawn again it has no size.
    const from = win.maximized ? { x: 0, y: 0, w: DESKTOP.w, h: task.offsetParent.offsetTop } : win
    // Gone from sight before it is squeezed into its button.
    const motion = el.animate(
      { transform: ['none', shrinkCss(shrink(from, taskRect(task), 1))], opacity: [1, 1, 0, 0] },
      { duration: SHRINK_MS, easing: 'ease-in-out', fill: 'both', direction: win.minimized ? 'normal' : 'reverse' }
    )
    motion.onfinish = () => { setGone(win.minimized); motion.cancel() }
    return () => motion.cancel()
  }, [win.minimized]) // eslint-disable-line react-hooks/exhaustive-deps
  return gone && win.minimized
}

function Window({ win, active, awake, onOpen }) {
  const { focus, close, minimize, maximize, move } = useWindows.getState()
  const drag = useRef(null)
  const frame = useRef(null)
  const gone = useShrinking(frame, win)
  const program = programOf(win.id)
  const title = program.heading ?? program.title
  const Run = program.run

  // The desktop is shown scaled, so a pixel of the mouse is not a pixel of it.
  const scale = () => frame.current.getBoundingClientRect().width / frame.current.offsetWidth || 1
  const down = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { mx: e.clientX, my: e.clientY, x: win.x, y: win.y, k: scale() }
  }
  const dragging = (e) => {
    const d = drag.current
    if (d) move(win.id, d.x + (e.clientX - d.mx) / d.k, d.y + (e.clientY - d.my) / d.k)
  }
  const up = () => { drag.current = null }

  const place = win.maximized
    ? { left: 0, top: 0, width: '100%', height: '100%' }
    : { left: win.x, top: win.y, width: win.w, height: win.h }
  return (
    <section
      ref={frame} role="dialog" aria-label={title} className={`kos-window ${active ? 'is-active' : ''} ${win.maximized ? 'is-maximized' : ''}`}
      style={{ ...place, zIndex: win.z, display: gone ? 'none' : undefined, pointerEvents: win.minimized ? 'none' : undefined }}
      onPointerDownCapture={() => { if (!active) focus(win.id) }}
    >
      <header
        className="kos-title" onPointerDown={down} onPointerMove={dragging} onPointerUp={up} onPointerCancel={up}
        onDoubleClick={(e) => { if (!e.target.closest('button')) maximize(win.id) }}
      >
        <Icon name={program.icon ?? program.id} type={program.type} size={16} />
        <span>{title}</span>
        <button type="button" aria-label="Minimize" onClick={() => minimize(win.id)}><i className="kos-min" /></button>
        <button type="button" aria-label={win.maximized ? 'Restore' : 'Maximize'} onClick={() => maximize(win.id)}><i className={win.maximized ? 'kos-restore' : 'kos-max'} /></button>
        <button type="button" aria-label="Close" onClick={() => close(win.id)}><i className="kos-close">✕</i></button>
      </header>
      <div className="kos-body">
        <Suspense fallback={<div className="kos-wait" />}>
          {program.folder && <Folder programs={program.folder} onOpen={onOpen} />}
          {program.project && <ProjectWindow project={program.project} onOpen={onOpen} />}
          {Run && <Run active={active && awake} />}
        </Suspense>
      </div>
    </section>
  )
}

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(t)
  }, [])
  return <time>{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
}

/** The window the website is in. It is only its frame: the page itself is laid on it by the room. */
function BrowserFrame({ title, frame }) {
  return (
    <section ref={frame} aria-hidden="true" className="kos-window kos-browser is-active">
      <header className="kos-title">
        <Icon name={BROWSER} size={16} /><span>{title}</span>
        <button type="button" tabIndex={-1}><i className="kos-min" /></button>
        <button type="button" tabIndex={-1}><i className="kos-max" /></button>
        <button type="button" tabIndex={-1}><i className="kos-close">✕</i></button>
      </header>
      <div className="kos-body" />
    </section>
  )
}

function Taskbar({ windows, active, browser, onBrowser, onPower }) {
  const { toggle } = useWindows.getState()
  return (
    <footer className="kos-bar">
      {onPower && (
        <button type="button" className="kos-task kos-power" aria-label="Turn off the screen and step away" title="Turn off" onClick={onPower}>
          <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="#a00" strokeWidth="2" aria-hidden="true"><path d="M8 1v7M4.5 3.5a5.5 5.5 0 1 0 7 0" /></svg>
        </button>
      )}
      {browser && (
        <button ref={browser.task} type="button" aria-pressed={browser.open} className="kos-task" onClick={onBrowser}>
          <Icon name={BROWSER} size={20} /><span>Browser</span>
        </button>
      )}
      {windows.map((w) => {
        const p = programOf(w.id)
        return (
          <button key={w.id} type="button" data-task={w.id} aria-pressed={active === w.id} className="kos-task" onClick={() => toggle(w.id)}>
            <Icon name={p.icon ?? p.id} type={p.type} size={20} /><span>{p.title}</span>
          </button>
        )
      })}
      <div className="kos-tray"><Clock /></div>
    </footer>
  )
}

/**
 * The whole computer, at its own size. Whoever shows it scales it, and says what the
 * browser does. In the room it is given `browser`, the window the website is in:
 * { title, open, frame, task }, its title being the address and the last two refs. Nothing runs unless it is `awake`.
 */
export default function Desktop({ onBrowser, onPower, browser, awake = true }) {
  const windows = useWindows((s) => s.windows)
  const active = activeOf(windows)
  const open = (p) => (p.id === BROWSER ? onBrowser() : useWindows.getState().open(p.id, p.size))
  return (
    <div className="kos" style={{ width: DESKTOP.w, height: DESKTOP.h }}>
      <div className="kos-desktop">
        <p className="kos-brand">Klæb<b>OS</b> <i>01</i></p>
        <Icons programs={DESKTOP_ICONS} onOpen={open} />
        {windows.map((w) => <Window key={w.id} win={w} active={active === w.id} awake={awake} onOpen={open} />)}
        {browser && <BrowserFrame title={browser.title} frame={browser.frame} />}
      </div>
      <Taskbar windows={windows} active={active} browser={browser} onBrowser={onBrowser} onPower={onPower} />
    </div>
  )
}
