import { useEffect, useState } from 'react'
import { useLanguage } from '../../../contexts/LanguageContext'
import { getProjectPhotos } from '../../../utils/data'
import { getAssetPath } from '../../../utils/paths'
import { blocks, inLanguage, pieces } from '../lib/readme'

const TEXT = {
  about: { en: 'About', no: 'Om' },
  pictures: { en: 'Pictures', no: 'Bilder' },
  video: { en: 'Video', no: 'Video' },
  documents: { en: 'Documents and links', no: 'Dokumenter og lenker' },
  next: { en: 'Next >', no: 'Neste >' },
  previous: { en: '< Back', no: '< Forrige' },
  newTab: { en: 'These open in a new tab.', no: 'Disse åpnes i en ny fane.' },
}

/** Whatever the project has to open, by the field it is in. */
const LINKS = [
  ['link', { en: 'Website', no: 'Nettside' }],
  ['githubLink', { en: 'Source code', no: 'Kildekode' }],
  ['pdfReport', { en: 'Report (PDF)', no: 'Rapport (PDF)' }],
  ['pdfAward', { en: 'Award (PDF)', no: 'Pris (PDF)' }],
  ['researchPaperLink', { en: 'Research paper', no: 'Forskningsartikkel' }],
]
const linksOf = (project) => LINKS.filter(([k]) => project[k]).map(([k, label]) => ({
  key: k,
  label: k === 'link' && project.linkLabel ? project.linkLabel : label,
  href: /^https?:/.test(project[k]) ? project[k] : getAssetPath(project[k]),
}))

const Rich = ({ text }) => pieces(text).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))

function About({ project, story }) {
  const { getText } = useLanguage()
  return (
    <div className="kos-read" tabIndex={0}>
      <h2>{getText(project.title)}</h2>
      {story
        ? story.map((b, i) => {
          if (b.kind === 'heading') return <h3 key={i}>{b.text}</h3>
          if (b.kind === 'list') return <ul key={i}>{b.items.map((t, k) => <li key={k}><Rich text={t} /></li>)}</ul>
          return <p key={i}><Rich text={b.text} /></p>
        })
        : getText(project.description).split('\n\n').map((t) => <p key={t}>{t}</p>)}
      <p className="kos-tags">{project.tags.map((t) => <span key={t}>{t}</span>)}</p>
    </div>
  )
}

function Pictures({ photos, title }) {
  const { getText } = useLanguage()
  const [at, setAt] = useState(0)
  const go = (by) => setAt((i) => (i + by + photos.length) % photos.length)
  return (
    <div className="kos-pictures">
      <div className="kos-picture"><img src={photos[at]} alt={`${title}, ${at + 1}`} draggable={false} /></div>
      <nav>
        <button type="button" className="kos-button" onClick={() => go(-1)}>{getText(TEXT.previous)}</button>
        <span>{at + 1} / {photos.length}</span>
        <button type="button" className="kos-button" onClick={() => go(1)}>{getText(TEXT.next)}</button>
      </nav>
    </div>
  )
}

export default function ProjectWindow({ project }) {
  const { getText, language } = useLanguage()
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
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{getText(TEXT[t])}</button>
        ))}
      </div>
      <div className="kos-sheet" role="tabpanel">
        {tab === 'about' && <About project={project} story={file && blocks(inLanguage(file, language))} />}
        {tab === 'pictures' && <Pictures photos={photos} title={getText(project.title)} />}
        {tab === 'video' && <video className="kos-video" src={getAssetPath(project.video)} controls preload="metadata" />}
        {tab === 'documents' && (
          <div className="kos-links">
            <p>{getText(TEXT.newTab)}</p>
            {links.map((l) => <a key={l.key} className="kos-button" href={l.href} target="_blank" rel="noopener noreferrer">{getText(l.label)}</a>)}
          </div>
        )}
      </div>
    </div>
  )
}
