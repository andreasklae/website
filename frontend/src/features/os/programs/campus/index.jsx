import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadCoursesData } from '../../../../utils/data'
import { BUILDINGS, HOMEWARD, NEW, STATION, moveIn, shortName } from './buildings.js'
import { newCampus } from './campus.js'
import { newCity } from './city.js'
import Course from './Course'
import Journey from './Journey'
import Picture, { calm } from './Picture'
import { newRoom } from './rooms/index.js'
import './campus.css'

const many = (n) => `${n} course${n === 1 ? '' : 's'}`

/** The button over a building, or over a train. */
const spotFor = (scene, place, note, onClick) => ({
  key: place.id, n: scene.names.indexOf(place.id) + 1, area: place.area, onClick,
  label: `${place.name}, ${note}`, tip: <><b>{place.name}</b>{note}</>,
})

function Bar({ back, onBack, title, children }) {
  return (
    <header className="cam-bar">
      <button type="button" className="kos-button" onClick={onBack}>◄ {back}</button>
      <p><b>{title}</b>{children}</p>
    </header>
  )
}

function Room({ building, courses, open, active, onOpen, onBack }) {
  const scene = useMemo(() => newRoom(building.id, courses.length), [building, courses])
  const spots = scene.things.map(({ area, plate }, i) => ({
    key: i, n: i + 1, area, plate, onClick: () => onOpen(i),
    label: `${courses[i].code}, ${shortName(courses[i])}`,
    text: <><b>{courses[i].code}</b>{shortName(courses[i])}</>,
  }))
  return (
    <div className={`cam-view cam-${building.id} cam-ink-${scene.ink}`}>
      <Picture scene={scene} spots={spots} active={active}>
        <Bar back={building.away ? 'Berlin' : 'Campus'} onBack={onBack} title={building.name}>{building.about}, {many(courses.length)}</Bar>
        {open !== null && <Course course={courses[open]} onClose={() => onOpen(null)} onNext={courses.length > 1 ? () => onOpen((open + 1) % courses.length) : null} />}
      </Picture>
    </div>
  )
}

function Places({ homes, active }) {
  // Where we are: 'campus', 'city', 'train' (on the way `to` one of them) or 'room'.
  const [view, setView] = useState({ at: 'campus' })
  const isNew = homes[NEW].length > 0
  const campus = useMemo(() => newCampus(isNew), [isNew])
  const city = useMemo(() => (view.at === 'city' ? newCity() : null), [view.at])
  const building = BUILDINGS.find((b) => b.id === view.building)

  const enter = (id) => setView({ at: 'room', building: id, open: null })
  const travel = useCallback((to) => {
    const from = to === 'city' ? HOMEWARD.id : STATION.id
    setView(calm() ? { at: to, from } : { at: 'train', to, from })
  }, [])
  const leave = useCallback(() => {
    if (view.at === 'city') travel('campus')
    else setView({ at: building.away ? 'city' : 'campus', from: building.id })
  }, [view, building, travel])

  useEffect(() => {
    if (!active) return undefined
    const key = (e) => {
      if (e.key !== 'Escape' || view.at === 'campus' || view.at === 'train') return
      e.preventDefault()
      // One step at a time: the course first, then the room, then Berlin.
      if (view.at === 'room' && view.open !== null) setView({ ...view, open: null })
      else leave()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [active, view, leave])

  if (view.at === 'train') return <Journey homeward={view.to === 'campus'} active={active} onArrive={() => setView({ at: view.to, from: view.from })} />
  if (view.at === 'room') {
    return <Room building={building} courses={homes[building.id]} open={view.open} active={active} onOpen={(open) => setView({ ...view, open })} onBack={leave} />
  }
  if (view.at === 'city') {
    const university = BUILDINGS.find((b) => b.away)
    const spots = [
      spotFor(city, university, many(homes[university.id].length), () => enter(university.id)),
      spotFor(city, HOMEWARD, 'back to the campus', () => travel('campus')),
    ]
    return (
      <div className="cam-view cam-city">
        <Picture key="city" scene={city} spots={spots} active={active} from={view.from}>
          <Bar back="Train home" onBack={leave} title="Berlin">{homes[university.id][0]?.semester.en}</Bar>
        </Picture>
      </div>
    )
  }
  const here = BUILDINGS.filter((b) => !b.away && homes[b.id].length)
  const spots = [
    ...here.map((b) => spotFor(campus, b, many(homes[b.id].length), () => enter(b.id))),
    spotFor(campus, STATION, 'trains to Berlin', () => travel('city')),
  ]
  return (
    <div className="cam-view cam-campus">
      <Picture key="campus" scene={campus} spots={spots} active={active} from={view.from}>
        <p className="cam-hint">Click a building to see the courses inside.</p>
      </Picture>
    </div>
  )
}

/** The courses as a small university: a building for each subject, and Berlin a train ride away. */
export default function Campus({ active }) {
  const [homes, setHomes] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let here = true
    loadCoursesData()
      .then((courses) => { if (here) setHomes(moveIn(courses)) })
      .catch(() => { if (here) setFailed(true) })
    return () => { here = false }
  }, [])
  return (
    <div className="cam">
      {homes && <Places homes={homes} active={active} />}
      {!homes && <p className={`cam-wait ${failed ? '' : 'is-loading'}`}>{failed ? 'The list of courses could not be loaded. Close the window and open it again to retry.' : 'Opening the campus…'}</p>}
    </div>
  )
}
