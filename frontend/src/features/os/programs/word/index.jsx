// KlæbWord, with the CV in it: something to read and scroll in, not to write in.
//
// The pages are set by the same code as the folder in the room, from the same
// Markdown as the PDFs, so there is one CV and this is it.
import { useEffect, useRef, useState } from 'react'
import { getAssetPath } from '../../../../utils/paths'
import { loadCvFonts } from '../../../room/lib/cvFonts'
import { PAPER, cvPages, fontOf } from '../../../room/lib/cvPages'
import './word.css'

const VERSIONS = [{ id: 'EN', label: 'English', lang: 'en' }, { id: 'NO', label: 'Norwegian', lang: 'no' }]
const ZOOMS = [75, 100, 125, 150]
/** Pixels to a point, at 100%. */
const POINT = 4 / 3
const file = (id, type) => getAssetPath(`docs/CV_Andreas_Klaeboe_${id}.${type}`)

/** What is on a page, a line at a time, so that it can be selected as it is read. */
function linesOf(items) {
  const lines = []
  for (const it of items) {
    const last = lines[lines.length - 1]
    if (it.text && last?.words && last.y === it.y) last.words.push(it)
    else lines.push(it.text ? { y: it.y, x: it.x, words: [it] } : it)
  }
  return lines
}

function useCv(version) {
  const [cv, setCv] = useState({ pages: null })
  useEffect(() => {
    let live = true
    const text = fetch(file(version, 'md')).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
    Promise.all([text, loadCvFonts()]).then(([markdown]) => {
      if (!live) return
      const ruler = document.createElement('canvas').getContext('2d')
      const measure = (word, style) => { ruler.font = fontOf(style); return ruler.measureText(word).width }
      setCv({ version, pages: cvPages(markdown, measure).map(linesOf) })
    }).catch((error) => { console.warn('[word] the CV could not be fetched', error); if (live) setCv({ version, failed: true }) })
    return () => { live = false }
  }, [version])
  return cv.version === version ? cv : { pages: null }
}

function Page({ lines, k, label }) {
  return (
    <article className="kw-page" aria-label={label} style={{ width: PAPER.w * k, height: PAPER.h * k }}>
      {lines.map((l, i) => {
        if (l.rule) return <hr key={i} style={{ left: l.x * k, top: l.y * k, width: l.w * k }} />
        if (l.dot) return <i key={i} style={{ left: (l.x - 1.7) * k, top: (l.y - 1.7) * k, width: 3.4 * k, height: 3.4 * k }} />
        const { size } = l.words[0]
        // `y` is the baseline; a line box twice the size has it 1.35 down, near enough for both fonts.
        return (
          <p key={i} style={{ left: l.x * k, top: (l.y - size * 1.35) * k, lineHeight: `${size * 2 * k}px` }}>
            {l.words.map((w, n) => {
              const style = { font: fontOf({ ...w, size: w.size * k }), lineHeight: 'inherit', color: w.colour }
              return w.link
                ? <a key={n} href={w.link} target="_blank" rel="noopener noreferrer" style={style}>{w.text}</a>
                : <span key={n} style={style}>{w.text}</span>
            })}
          </p>
        )
      })}
    </article>
  )
}

function Menu({ name, open, onOpen, children }) {
  return (
    <div className="kw-menu">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => onOpen(open ? null : name)} onPointerEnter={() => onOpen((now) => (now ? name : now))}>{name}</button>
      {open && <div role="menu" className="kw-list" onClick={() => onOpen(null)}>{children}</div>}
    </div>
  )
}

const Tick = ({ on, children, ...rest }) => <button type="button" role="menuitemradio" aria-checked={on} {...rest}><b>{on ? '✓' : ''}</b>{children}</button>

export default function Word({ active }) {
  const [version, setVersion] = useState('EN')
  const [zoom, setZoom] = useState(100)
  const [menu, setMenu] = useState(null)
  const [at, setAt] = useState(1)
  const desk = useRef(null)
  const { pages, failed } = useCv(version)
  const k = (POINT * zoom) / 100

  useEffect(() => { if (active) desk.current?.focus({ preventScroll: true }) }, [active, pages])
  useEffect(() => {
    if (!menu || !active) return undefined
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); setMenu(null) } }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [menu, active])

  const onScroll = () => {
    const el = desk.current
    const middle = el.scrollTop + el.clientHeight / 2
    setAt([...el.querySelectorAll('.kw-page')].filter((p) => p.offsetTop < middle).length || 1)
  }
  const read = (id) => { setVersion(id); setAt(1); desk.current.scrollTop = 0 }
  // The same place on the page stays where it is.
  const look = (next) => {
    const el = desk.current
    const share = el.scrollTop / el.scrollHeight
    setZoom(next)
    requestAnimationFrame(() => { el.scrollTop = share * el.scrollHeight })
  }

  return (
    <div className="kw" onPointerDown={(e) => { if (menu && !e.target.closest('.kw-menu')) setMenu(null) }}>
      <div className="kw-menus">
        <Menu name="File" open={menu === 'File'} onOpen={setMenu}>
          {VERSIONS.map((v) => <a key={v.id} role="menuitem" href={file(v.id, 'pdf')} download><b />Save as PDF ({v.label})</a>)}
        </Menu>
        <Menu name="View" open={menu === 'View'} onOpen={setMenu}>
          {VERSIONS.map((v) => <Tick key={v.id} on={v.id === version} onClick={() => read(v.id)}>{v.label}</Tick>)}
          <hr />
          {ZOOMS.map((z) => <Tick key={z} on={z === zoom} onClick={() => look(z)}>{z}%</Tick>)}
        </Menu>
        {['Edit', 'Insert', 'Format', 'Table'].map((name) => <span key={name} title="This document is read-only">{name}</span>)}
      </div>
      <div className="kw-tools">
        <a className="kos-button" href={file(version, 'pdf')} download>Save as PDF</a>
        <label>Language <select value={version} onChange={(e) => read(e.target.value)}>{VERSIONS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}</select></label>
        <label>Zoom <select value={zoom} onChange={(e) => look(Number(e.target.value))}>{ZOOMS.map((z) => <option key={z} value={z}>{z}%</option>)}</select></label>
      </div>
      <div ref={desk} className="kw-desk" tabIndex="0" aria-label="CV" lang={VERSIONS.find((v) => v.id === version).lang} onScroll={onScroll}>
        {failed && <p className="kw-note">The document could not be opened. Is the computer online?</p>}
        {pages?.map((lines, i) => <Page key={i} lines={lines} k={k} label={`Page ${i + 1}`} />)}
      </div>
      <footer className="kw-status">
        <span>Page {at} of {pages?.length ?? 1}</span><span>{zoom}%</span><span>Read-only</span>
      </footer>
    </div>
  )
}
