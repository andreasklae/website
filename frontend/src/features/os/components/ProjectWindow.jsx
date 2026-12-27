import { useEffect, useState } from 'react'
import { getProjectPhotos } from '../../../utils/data'
import { getAssetPath } from '../../../utils/paths'
import { programOf } from '../lib/programs'
import { blocks, inLanguage, pieces } from '../lib/readme'

const TEXT = {
  about: 'About',
  pictures: 'Pictures',
  video: 'Video',
  documents: 'Documents and links',
  next: 'Next >',
  previous: '< Back',
  newTab: 'These open in a new tab.',
}

/** Whatever the project has to open, by the field it is in. */
const LINKS = [
  ['link', 'Website'],
  ['githubLink', 'Source code'],
  ['pdfReport', 'Report (PDF)'],
  ['pdfAward', 'Award (PDF)'],
  ['researchPaperLink', 'Research paper'],
]
const linksOf = (project) => LINKS.filter(([k]) => project[k]).map(([k, label]) => ({
  key: k,
  label: k === 'link' && project.linkLabel ? project.linkLabel.en : label,
  href: /^https?:/.test(project[k]) ? project[k] : getAssetPath(project[k]),
}))

const Rich = ({ text }) => pieces(text).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))

function About({ project, story, onOpen }) {
  return (
    <div className="kos-read" tabIndex={0}>
      <h2>{project.title.en}</h2>
      {project.program && <p><button type="button" className="kos-button" onClick={() => onOpen(programOf(project.program))}>Start the program</button></p>}
      {story
        ? story.map((b, i) => {
          if (b.kind === 'heading') return <h3 key={i}>{b.text}</h3>
          if (b.kind === 'list') return <ul key={i}>{b.items.map((t, k) => <li key={k}><Rich text={t} /></li>)}</ul>
          return <p key={i}><Rich text={b.text} /></p>
        })
        : project.description.en.split('\n\n').map((t) => <p key={t}>{t}</p>)}
      <p className="kos-tags">{project.tags.map((t) => <span key={t}>{t}</span>)}</p>
    </div>
  )
}

function Pictures({ photos, title }) {
  const [at, setAt] = useState(0)
  const go = (by) => setAt((i) => (i + by + photos.length) % photos.length)
  return (
    <div className="kos-pictures">
      <div className="kos-picture"><img src={photos[at]} alt={`${title}, ${at + 1}`} draggable={false} /></div>
      <nav>
        <button type="button" className="kos-button" onClick={() => go(-1)}>{TEXT.previous}</button>
        <span>{at + 1} / {photos.length}</span>
        <button type="button" className="kos-button" onClick={() => go(1)}>{TEXT.next}</button>
      </nav>
    </div>
  )
}

export default function ProjectWindow({ project, onOpen }) {
  const [tab, setTab] = useState('about')
  const [photos, setPhotos] = useState([])
  const [file, setFile] = useState(null)
  const links = linksOf(project)

  useEffect(() => {
    let here = true
    getProjectPhotos(project.id).then((p) => { if (here) setPhotos(p) })
    if (project.readme) {
      fetch(getAssetPath(project.readme)).then((r) => (r.ok ? r.text() : null)).then((t) => { if (here && t && !/^\s*</.test(t)) setFile(t) }).catch(() => {})
    }
    return () => { here = false }
  }, [project])

  const tabs = ['about', photos.length && 'pictures', project.video && 'video', links.length && 'documents'].filter(Boolean)
  return (
    <div className="kos-project">
      <div role="tablist" className="kos-tabs">
        {tabs.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{TEXT[t]}</button>
        ))}
      </div>
      <div className="kos-sheet" role="tabpanel">
        {tab === 'about' && <About project={project} story={file && blocks(inLanguage(file, 'en'))} onOpen={onOpen} />}
        {tab === 'pictures' && <Pictures photos={photos} title={project.title.en} />}
        {tab === 'video' && <video className="kos-video" src={getAssetPath(project.video)} controls preload="metadata" />}
        {tab === 'documents' && (
          <div className="kos-links">
            <p>{TEXT.newTab}</p>
            {links.map((l) => <a key={l.key} className="kos-button" href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>)}
          </div>
        )}
      </div>
    </div>
  )
}
