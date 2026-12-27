import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { img } from '../assets'
import { clockTime, degrees, skyName } from '../format'
import { PLACES, placeById, searchPlaces } from '../places'
import { forecast } from '../weather'
import Icon from './Icon'

function Search({ favourites, onFavourite, onChoose, onClose }) {
  const [query, setQuery] = useState('')
  const input = useRef(null)
  useEffect(() => { input.current.focus({ preventScroll: true }) }, [])
  const results = searchPlaces(query)
  return (
    <div className="vs-overlay" role="dialog" aria-label="Search for a place" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="vs-search">
        <form onSubmit={(e) => { e.preventDefault(); if (results[0]) onChoose(results[0].id) }}>
          <Icon name="search" />
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." aria-label="Place name" autoComplete="off" spellCheck="false" />
          <button type="button" aria-label={query ? 'Clear the search' : 'Close the search'} onClick={() => (query ? setQuery('') : onClose())}><Icon name="close" /></button>
        </form>
        <ul>
          {results.map((p) => {
            const saved = favourites.includes(p.id)
            return (
              <li key={p.id}>
                <button type="button" className="vs-result" onClick={() => onChoose(p.id)}>
                  <strong>{p.name}</strong>
                  <small>{p.municipality}, {p.county}</small>
                </button>
                <button type="button" className="vs-mark" aria-label={`Favourite ${p.name}`} aria-pressed={saved} onClick={() => onFavourite(p.id)}><Icon name={saved ? 'bookmark' : 'bookmarkLine'} /></button>
              </li>
            )
          })}
          {!results.length && <li className="vs-none">No results. The demo knows {PLACES.length} places.</li>}
        </ul>
      </div>
    </div>
  )
}

function Favourite({ id, now, onChoose, onFavourite }) {
  const place = placeById(id)
  const { now: hour } = forecast(place, now)
  return (
    <li className="vs-glass vs-favourite">
      <button type="button" className="vs-open" onClick={() => onChoose(id)}>
        <span>
          <strong>{place.name}</strong>
          <small><Icon name="history" size={16} /> {clockTime(now)}</small>
        </span>
        <span>
          <img src={img(hour.symbol)} alt={skyName(hour.symbol)} width="80" height="80" />
          <small>{degrees(hour.temp)}</small>
        </span>
      </button>
      <button type="button" className="vs-unmark" aria-label={`Remove ${place.name} from favourites`} onClick={() => onFavourite(id)}><Icon name="bookmark" size={22} /></button>
    </li>
  )
}

export default function Places({ favourites, now, onFavourite, onChoose, onRefresh, refreshed }) {
  const [searching, setSearching] = useState(false)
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
          {favourites.length
            ? <ul className="vs-list">{favourites.map((id) => <Favourite key={id} id={id} now={now} onChoose={onChoose} onFavourite={onFavourite} />)}</ul>
            : <p className="vs-glass vs-calm">No favourites added</p>}
        </div>
      </div>
      {searching && <Search favourites={favourites} onFavourite={onFavourite} onChoose={onChoose} onClose={close} />}
    </>
  )
}
