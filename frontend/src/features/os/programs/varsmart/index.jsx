// VærSmart, a student app from 2024, recreated in a window: invented weather, no network.
import { useEffect, useMemo, useState } from 'react'
import { adviseDay, adviseNow, adviseWeek } from './advice'
import { img } from './assets'
import { weekday } from './format'
import { placeById } from './places'
import { load, save } from './store'
import { allWarnings, warningsNear } from './warnings'
import { forecast as forecastFor, norwayDay } from './weather'
import Home from './ui/Home'
import Icon from './ui/Icon'
import Places from './ui/Places'
import Settings from './ui/Settings'
import Warnings from './ui/Warnings'
import './vs.css'

const TABS = [
  { id: 'home', label: 'Home', on: 'home', off: 'homeLine' },
  { id: 'places', label: 'Search and favourites', on: 'search', off: 'search' },
  { id: 'warnings', label: 'Warnings', on: 'warning', off: 'warningLine' },
  { id: 'settings', label: 'Settings', on: 'gear', off: 'gear' },
]

export default function Varsmart({ active }) {
  const [state, setState] = useState(load)
  const [tab, setTab] = useState('home')
  const [now, setNow] = useState(() => Date.now())
  const [refreshed, setRefreshed] = useState(0)
  // How many times each bubble has been asked. The main one also says hello, the first time it is seen.
  const [requests, setRequests] = useState({ now: 0, day: 0, week: 0 })
  const [greeted, setGreeted] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => { save(state) }, [state])
  // No clock of its own: the time is read again when someone comes back to the window.
  const [wasActive, setWasActive] = useState(active)
  if (active !== wasActive) {
    setWasActive(active)
    if (active) setNow(Date.now())
  }

  const place = placeById(state.place)
  const forecast = useMemo(() => forecastFor(place, now), [place, now])
  const warnings = useMemo(() => allWarnings(now), [now])
  const nearby = warningsNear(place, warnings)

  const { age, hobbies } = state
  const today = norwayDay(now)
  const dayName = (i) => (i ? weekday(today + i) : 'today')
  const context = { place, forecast, warnings: nearby, age, hobbies, dayName }
  const advice = {
    now: adviseNow({ ...context, turn: requests.now }),
    day: adviseDay({ ...context, turn: requests.day }),
    week: adviseWeek({ ...context, turn: requests.week }),
  }

  const change = (patch) => setState((s) => ({ ...s, ...patch }))
  const go = (id) => {
    if (tab === 'home' && id !== 'home') setGreeted(true)
    setTab(id)
  }
  const choose = (id) => { change({ place: id }); go('home') }
  const toggleFavourite = (id) => {
    const had = state.favourites.includes(id)
    change({ favourites: had ? state.favourites.filter((f) => f !== id) : [...state.favourites, id] })
    setToast((t) => ({ n: (t?.n ?? 0) + 1, text: `${placeById(id).name} ${had ? 'removed from' : 'added to'} favourites` }))
  }
  const refresh = () => { setNow(Date.now()); setRefreshed((n) => n + 1) }

  return (
    <div className="vs-root">
      <div className="vs-backdrop" style={{ backgroundImage: `url(${img(`blur-${state.background}`)})` }} />
      <div className={`vs-phone vs-theme-${state.background}`}>
        <main className="vs-view">
          {tab === 'home' && (
            <Home
              forecast={forecast} now={now} warnings={nearby} advice={advice} background={state.background} active={active}
              requests={requests} greet={!greeted}
              onAsk={(topic) => setRequests((r) => ({ ...r, [topic]: r[topic] + 1 }))}
              favourite={state.favourites.includes(place.id)} onFavourite={() => toggleFavourite(place.id)}
              onRefresh={refresh} refreshed={refreshed}
            />
          )}
          {tab === 'places' && <Places favourites={state.favourites} now={now} onFavourite={toggleFavourite} onChoose={choose} onRefresh={refresh} refreshed={refreshed} />}
          {tab === 'warnings' && <Warnings warnings={warnings} onRefresh={refresh} refreshed={refreshed} />}
          {tab === 'settings' && <Settings age={age} hobbies={hobbies} background={state.background} onChange={change} />}
        </main>
        {toast && <p key={toast.n} className="vs-toast" role="status" onAnimationEnd={() => setToast(null)}>{toast.text}</p>}
        <nav className="vs-nav" aria-label="VærSmart">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-label={t.label} title={t.label} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
              <Icon name={tab === t.id ? t.on : t.off} size={tab === t.id ? 36 : 32} />
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}
