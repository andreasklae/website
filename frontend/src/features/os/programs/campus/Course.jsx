import { useEffect, useRef } from 'react'
import { getAssetPath } from '../../../../utils/paths'

function Out({ href, children }) {
  return <a className="kos-button" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

/**
 * All there is to say about one course. `portfolioLink` is left out: on the flat site it only
 * scrolls to a project further up the same page, and here the projects have a folder of their own.
 */
export default function Course({ course, onClose, onNext }) {
  const box = useRef(null)
  // The keyboard goes back to where it was when this closes.
  useEffect(() => {
    const before = document.activeElement
    return () => before?.focus({ preventScroll: true })
  }, [])
  useEffect(() => { box.current.focus({ preventScroll: true }) }, [course])
  const facts = [['Code', course.code], ['Semester', course.semester.en], ['Credits', `${course.ects} ECTS`], ['Grade', course.grade]]
  return (
    <div className="cam-dim" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <section ref={box} tabIndex={-1} role="dialog" aria-label={course.name.en} className="kos-window is-active cam-course">
        <header className="kos-title">
          <span>{course.code}</span>
          <button type="button" aria-label="Close" onClick={onClose}><i className="kos-close">✕</i></button>
        </header>
        <div className="kos-read" tabIndex={0}>
          <h2>{course.name.en}</h2>
          <dl>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
          <p>{course.summary.en}</p>
          <div className="kos-tags">{course.tags.en.map((t) => <span key={t}>{t}</span>)}</div>
        </div>
        <footer>
          {course.link && <Out href={course.link}>Course page</Out>}
          {course.pdfExam && <Out href={getAssetPath(course.pdfExam)}>Exam (PDF)</Out>}
          {course.githubLink && <Out href={course.githubLink}>Source code</Out>}
          {onNext && <button type="button" className="kos-button cam-next" onClick={onNext}>Next course</button>}
        </footer>
      </section>
    </div>
  )
}
