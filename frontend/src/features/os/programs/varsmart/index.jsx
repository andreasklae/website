// VærSmart, a student app from 2024, recreated in a window: real weather, and an invented one to fall back on.
import { useEffect, useRef, useState } from 'react'
import { adviseDay, adviseNow, adviseWeek } from './advice'
import { img } from './assets'
import { weekday } from './format'
import { mayLocate, myPlace } from './live'
import { load, save } from './store'
import { dayAt } from './sun'
import { useLive, warningsFor, weatherFor } from './useLive'
import { warningsNear } from './warnings'
import Home from './ui/Home'
import Icon from './ui/Icon'
import Places from './ui/Places'
import Settings from './ui/Settings'
import Warnings from './ui/Warnings'
import Welcome from './ui/Welcome'
import './vs.css'

const TABS = [
  { id: 'home', label: 'Home', on: 'home', off: 'homeLine' },
  { id: 'places', label: 'Search and favourites', on: 'search', off: 'search' },
  { id: 'warnings', label: 'Warnings', on: 'warning', off: 'warningLine' },
  { id: 'settings', label: 'Settings', on: 'gear', off: 'gear' },
]

/** With my position first among the favourites, and shown. */
const at = (me) => (s) => ({ ...s, place: me, favourites: [me, ...s.favourites.filter((p) => p.id !== 'me')] })

export default function Varsmart({ active }) {
  const [state, setState] = useState(load)
  const [tab, setTab] = useState('home')
  const [now, setNow] = useState(() => Date.now())
  const [refreshed, setRefreshed] = useState(0)
  // How many times each bubble has been asked, from anywhere so that no two visits begin alike.
  // The main one also thinks and types on its own, whenever the place is another than last seen.
  const [requests, setRequests] = useState(() => { const n = Math.floor(Math.random() * 1000) * 3; return { now: n, day: n, week: n } })
  const [greeted, setGreeted] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => { save(state) }, [state])
  // No clock of its own: the time is read again when someone comes back to the window.
  const [wasActive, setWasActive] = useState(active)
  if (active !== wasActive) {
    setWasActive(active)
    if (active) setNow(Date.now())
  }

  const { place, favourites } = state
  // Someone who has given their position before has perhaps moved since.
  const first = useRef(state)
  useEffect(() => {
    const me = [first.current.place, ...first.current.favourites].find((p) => p.id === 'me')
    if (!me) return undefined
    let gone = false
    mayLocate().then((may) => may && myPlace(me)).then((found) => {
      if (gone || !found || found === me) return
      setState((s) => ({ ...s, place: s.place.id === 'me' ? found : s.place, favourites: s.favourites.map((p) => (p.id === 'me' ? found : p)) }))
    }).catch(() => { /* The old one will do. */ })
    return () => { gone = true }
  }, [])

  useLive(tab === 'places' ? [place, ...favourites] : [place], now, active && state.welcomed)
  const { forecast, source, at: fetched } = weatherFor(place, now)
  const alerts = warningsFor(now, source === 'demo')
  const nearby = warningsNear(place, alerts.warnings)

  const today = dayAt(place, now)
  const context = { place, forecast, warnings: nearby, date: new Date(now), dayName: (day) => (day === today ? 'today' : weekday(day)) }
  const advice = forecast && {
    now: adviseNow({ ...context, turn: requests.now }),
    day: adviseDay({ ...context, turn: requests.day }),
    week: adviseWeek({ ...context, turn: requests.week }),
  }

  const change = (patch) => setState((s) => ({ ...s, ...patch }))
  const say = (text) => setToast((t) => ({ n: (t?.n ?? 0) + 1, text }))
  const go = (id) => {
    if (tab === 'home' && id !== 'home') setGreeted(place.id)
    setTab(id)
  }
  const choose = (chosen) => { change({ place: chosen }); go('home') }
  const isFavourite = (p) => favourites.some((f) => f.id === p.id)
  const toggleFavourite = (p) => {
    const had = isFavourite(p)
    change({ favourites: had ? favourites.filter((f) => f.id !== p.id) : [...favourites, p] })
    say(`${p.name} ${had ? 'removed from' : 'added to'} favourites`)
  }
  const refresh = () => { setNow(Date.now()); setRefreshed((n) => n + 1) }
  const locate = async () => {
    const me = await myPlace()
    setNow(Date.now())
    setState(at(me))
    return me
  }

  if (!state.welcomed) {
    return (
      <div className="vs-root">
        <div className="vs-backdrop" style={{ backgroundImage: `url(${img(`blur-${state.background}`)})` }} />
        <div className={`vs-phone vs-theme-${state.background}`}><Welcome onLocate={locate} onDone={() => { setNow(Date.now()); change({ welcomed: true }) }} /></div>
      </div>
    )
  }

  return (
    <div className="vs-root">
      <div className="vs-backdrop" style={{ backgroundImage: `url(${img(`blur-${state.background}`)})` }} />
      <div className={`vs-phone vs-theme-${state.background}`}>
        <main className="vs-view">
          {tab === 'home' && (
            <Home
              place={place} forecast={forecast} source={source} fetched={fetched} now={now} warnings={nearby} alerts={alerts.source} advice={advice}
              background={state.background} active={active} requests={requests} greet={greeted !== place.id}
              onAsk={(topic) => setRequests((r) => ({ ...r, [topic]: r[topic] + 1 }))}
              favourite={isFavourite(place)} onFavourite={() => toggleFavourite(place)}
              onRefresh={refresh} refreshed={refreshed}
            />
          )}
          {tab === 'places' && (
            <Places
              favourites={favourites} isFavourite={isFavourite} now={now} onFavourite={toggleFavourite} onChoose={choose}
              onLocate={() => locate().then(() => go('home'))} onRefresh={refresh} refreshed={refreshed}
            />
          )}
          {tab === 'warnings' && <Warnings warnings={alerts.warnings} source={alerts.source} onRefresh={refresh} refreshed={refreshed} />}
          {tab === 'settings' && <Settings background={state.background} onChange={change} />}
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
