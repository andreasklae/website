import { Suspense, useEffect, useRef, useState } from 'react'
import { BROWSER, DESKTOP_ICONS, programOf } from '../lib/programs'
import { activeOf, useWindows } from '../lib/windows'
import { DESKTOP } from '../lib/screen'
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

function Window({ win, active, onOpen }) {
  const { focus, close, minimize, maximize, move } = useWindows.getState()
  const drag = useRef(null)
  const frame = useRef(null)
  const program = programOf(win.id)
  const { title } = program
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
      ref={frame} role="dialog" aria-label={title} className={`kos-window ${active ? 'is-active' : ''}`}
      style={{ ...place, zIndex: win.z, display: win.minimized ? 'none' : undefined }}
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
          {Run && <Run active={active} />}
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

function Taskbar({ windows, active }) {
  const { toggle } = useWindows.getState()
  return (
    <footer className="kos-bar">
      {windows.map((w) => {
        const p = programOf(w.id)
        return (
          <button key={w.id} type="button" aria-pressed={active === w.id} className="kos-task" onClick={() => toggle(w.id)}>
            <Icon name={p.icon ?? p.id} type={p.type} size={16} /><span>{p.title}</span>
          </button>
        )
      })}
      <div className="kos-tray"><Clock /></div>
    </footer>
  )
}

/** The whole computer, at its own size. Whoever shows it scales it, and says what the browser does. */
export default function Desktop({ onBrowser }) {
  const windows = useWindows((s) => s.windows)
  const active = activeOf(windows)
  const open = (p) => (p.id === BROWSER ? onBrowser() : useWindows.getState().open(p.id, p.size))
  return (
    <div className="kos" style={{ width: DESKTOP.w, height: DESKTOP.h }}>
      <div className="kos-desktop">
        <p className="kos-brand">Klæb<b>OS</b> <i>01</i></p>
        <Icons programs={DESKTOP_ICONS} onOpen={open} />
        {windows.map((w) => <Window key={w.id} win={w} active={active === w.id} onOpen={open} />)}
      </div>
      <Taskbar windows={windows} active={active} />
    </div>
  )
}
