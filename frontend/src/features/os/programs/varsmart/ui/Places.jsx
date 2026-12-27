import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { img } from '../assets'
import { clockTime, degrees, pictureOf, skyName } from '../format'
import { findPlaces } from '../live'
import { distanceKm, searchPlaces } from '../places'
import { weatherFor } from '../useLive'
import Icon from './Icon'
import { sorry } from './locating'

/** The ones the app knows, and then the world's, without saying the same place twice. */
const together = (known, found) => [...known, ...found.filter((p) => !known.some((k) => k.name === p.name && distanceKm(k, p) < 25))]

/** Looks the world over for a name, a moment after the last key was pressed. */
function useSearch(query) {
  const [answer, setAnswer] = useState({ query: '', found: [], failed: false })
  const wanted = query.trim()
  useEffect(() => {
    if (wanted.length < 2) return undefined
    const stop = new AbortController()
    const timer = setTimeout(() => {
      findPlaces(wanted, stop.signal)
        .then((found) => setAnswer({ query: wanted, found, failed: false }))
        .catch(() => { if (!stop.signal.aborted) setAnswer({ query: wanted, found: [], failed: true }) })
    }, 250)
    return () => { clearTimeout(timer); stop.abort() }
  }, [wanted])
  const waiting = wanted.length >= 2 && answer.query !== wanted
  // The last answer stays until the next one is here, so that the list does not blink.
  return { results: together(searchPlaces(query), wanted.length >= 2 && !waiting ? answer.found : []), waiting, failed: !waiting && answer.failed && wanted.length >= 2 }
}

function Search({ isFavourite, onFavourite, onChoose, onLocate, onClose }) {
  const [query, setQuery] = useState('')
  const [locating, setLocating] = useState(false)
  const [problem, setProblem] = useState(null)
  const input = useRef(null)
  useEffect(() => { input.current.focus({ preventScroll: true }) }, [])
  const { results, waiting, failed } = useSearch(query)
  // Enter may come before the answer does: then the first result is chosen when it is here.
  const [eager, setEager] = useState(null)
  const best = results[0]
  useEffect(() => {
    if (eager === null || waiting) return
    setEager(null)
    if (eager === query && best) onChoose(best)
  }, [eager, waiting, query, best, onChoose])
  const locate = () => {
    setLocating(true)
    setProblem(null)
    onLocate().catch((error) => { setProblem(sorry(error)); setLocating(false) })
  }
  return (
    <div className="vs-overlay" role="dialog" aria-label="Search for a place" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="vs-search">
        <form onSubmit={(e) => { e.preventDefault(); if (query.trim()) setEager(query) }}>
          <Icon name="search" />
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the whole world..." aria-label="Place name" autoComplete="off" spellCheck="false" maxLength="60" />
          <button type="button" aria-label={query ? 'Clear the search' : 'Close the search'} onClick={() => (query ? setQuery('') : onClose())}><Icon name="close" /></button>
        </form>
        {!query && (
          <button type="button" className="vs-locate" disabled={locating} onClick={locate}><Icon name="pin" /> {locating ? 'Finding you...' : 'Use my position'}</button>
        )}
        {problem && <p role="alert" className="vs-problem">{problem}</p>}
        <ul aria-busy={waiting}>
          {results.map((p) => {
            const saved = isFavourite(p)
            return (
              <li key={p.id}>
                <button type="button" className="vs-result" onClick={() => onChoose(p)}>
                  <strong>{p.name}</strong>
                  <small>{p.region}</small>
                </button>
                <button type="button" className="vs-mark" aria-label={`Favourite ${p.name}`} aria-pressed={saved} onClick={() => onFavourite(p)}><Icon name={saved ? 'bookmark' : 'bookmarkLine'} /></button>
              </li>
            )
          })}
          {waiting && <li className="vs-none">Searching...</li>}
          {failed && <li className="vs-none">The place search can’t be reached just now. These are the places I know myself.</li>}
          {!results.length && !waiting && !failed && <li className="vs-none">{query.trim().length < 2 ? 'Write a little more.' : `No place called “${query.trim()}”.`}</li>}
        </ul>
      </div>
    </div>
  )
}

function Favourite({ place, now, onChoose, onFavourite }) {
  const { forecast, source } = weatherFor(place, now)
  const hour = forecast?.now
  return (
    <li className="vs-glass vs-favourite">
      <button type="button" className="vs-open" onClick={() => onChoose(place)}>
        <span>
          <strong>{place.name}</strong>
          <small><Icon name={place.id === 'me' ? 'pin' : 'history'} size={16} /> {place.id === 'me' && 'My position, '}{clockTime(now, place.tz)}</small>
        </span>
        <span>
          {hour ? <img src={img(pictureOf(hour.symbol))} alt={skyName(hour.symbol)} width="80" height="80" /> : <span className="vs-blank" />}
          <small>{hour ? degrees(hour.temp) : '...'}{source === 'demo' && ' (demo)'}</small>
        </span>
      </button>
      <button type="button" className="vs-unmark" aria-label={`Remove ${place.name} from favourites`} onClick={() => onFavourite(place)}><Icon name="bookmark" size={22} /></button>
    </li>
  )
}

export default function Places({ favourites, isFavourite, now, onFavourite, onChoose, onLocate, onRefresh, refreshed }) {
  const [searching, setSearching] = useState(false)
  // Somebody at home need not see their home twice.
  const me = favourites.find((p) => p.id === 'me')
  const shown = favourites.filter((p) => !me || p === me || p.name !== me.name || distanceKm(p, me) > 25)
  const opener = useRef(null)
  const close = () => {
    flushSync(() => setSearching(false))
    opener.current.focus({ preventScroll: true })
  }
  return (
    <>
      {/* Out of reach of the keyboard while the search lies over it. */}
      <div className="vs-screen" inert={searching}>
        <div className="vs-stack">
          <button ref={opener} type="button" className="vs-glass vs-searchbar" onClick={() => setSearching(true)}><Icon name="search" /> Search for a place...</button>
          <div className="vs-title">
            <h1>Favourites:</h1>
            <button type="button" className="vs-glass" aria-label="Refresh favourites" onClick={onRefresh}>
              <span key={refreshed} className={refreshed ? 'vs-spin' : undefined}><Icon name="refresh" size={30} /></span>
            </button>
          </div>
          {shown.length
            ? <ul className="vs-list">{shown.map((p) => <Favourite key={p.id} place={p} now={now} onChoose={onChoose} onFavourite={onFavourite} />)}</ul>
            : <p className="vs-glass vs-calm">No favourites added</p>}
        </div>
      </div>
      {searching && <Search isFavourite={isFavourite} onFavourite={onFavourite} onChoose={onChoose} onLocate={onLocate} onClose={close} />}
    </>
  )
}
