import { useRef, useState } from 'react'
import { img } from '../assets'
import { clockTime, degrees, skyName, weekday } from '../format'
import Icon from './Icon'
import SpeakingPraktisk from './MrPraktisk'
import Warning from './Warning'
import Details from './Details'

function Current({ forecast, now, favourite, onFavourite, onRefresh, refreshed }) {
  const { place, now: hour, today } = forecast
  return (
    <section className="vs-glass vs-current" aria-label={`Weather in ${place.name} now`}>
      <header>
        <div>
          <h1>{place.name}</h1>
          <p><Icon name="history" size={18} /> {clockTime(now)}</p>
        </div>
        <button type="button" aria-label="Refresh the weather" onClick={onRefresh}>
          <span key={refreshed} className={refreshed ? 'vs-spin' : undefined}><Icon name="refresh" size={36} /></span>
        </button>
        <button type="button" aria-label="Favourite" aria-pressed={favourite} onClick={onFavourite}><Icon name={favourite ? 'bookmark' : 'bookmarkLine'} size={36} /></button>
      </header>
      <div className="vs-current-row">
        <div>
          <p className="vs-temp">{degrees(hour.temp)}</p>
          <p className="vs-range">
            <span className="vs-high"><Icon name="up" size={18} /></span><span aria-label="High today">{degrees(today.high)}</span>
            <span className="vs-low"><Icon name="down" size={18} /></span><span aria-label="Low today">{degrees(today.low)}</span>
          </p>
        </div>
        <img className="vs-symbol" src={img(hour.symbol)} alt={skyName(hour.symbol)} width="100" height="100" />
      </div>
    </section>
  )
}

function Warnings({ warnings, place }) {
  const [page, setPage] = useState(0)
  if (!warnings.length) {
    return (
      <section className="vs-glass vs-calm">
        <strong>No warnings</strong>
        <p>Nothing to worry about near {place.name}.</p>
      </section>
    )
  }
  const shown = Math.min(page, warnings.length - 1)
  return (
    <section className="vs-pager" aria-label="Warnings nearby">
      <Warning key={warnings[shown].id} warning={warnings[shown]} near={place.name} />
      {warnings.length > 1 && (
        <div className="vs-pages">
          {warnings.map((w, i) => <button key={w.id} type="button" aria-label={`Warning ${i + 1} of ${warnings.length}`} aria-current={i === shown || undefined} onClick={() => setPage(i)} />)}
        </div>
      )}
    </section>
  )
}

function Hours({ hours }) {
  const row = useRef(null)
  const scroll = (way) => row.current.scrollBy({ left: way * 280, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return (
    <section className="vs-bleed">
      <div className="vs-heading">
        <h2 className="vs-glass">The next 24 hours</h2>
        <button type="button" className="vs-glass" aria-label="Earlier hours" onClick={() => scroll(-1)}><Icon name="left" /></button>
        <button type="button" className="vs-glass" aria-label="Later hours" onClick={() => scroll(1)}><Icon name="right" /></button>
      </div>
      <ul ref={row} className="vs-hours" tabIndex="0" aria-label="Hour by hour">
        {hours.map((h) => (
          <li key={h.hour} className="vs-glass">
            <span>{String(h.clock).padStart(2, '0')}:00</span>
            <img src={img(h.symbol)} alt={skyName(h.symbol)} width="72" height="72" />
            <span>{degrees(h.temp)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Week({ days }) {
  return (
    <section>
      <div className="vs-heading"><h2 className="vs-glass">The weather this week</h2></div>
      <table className="vs-glass vs-week">
        <thead><tr><th>Day</th><th>High / low</th><th>Weather</th></tr></thead>
        <tbody>
          {days.map((d, i) => (
            <tr key={d.day}>
              <th scope="row">{i ? weekday(d.day).slice(0, 3) : 'Today'}</th>
              <td>{Math.round(d.high) + 0}° <small>/ {Math.round(d.low) + 0}°</small><small className="vs-wet">{d.rain ? `${d.rain.toFixed(1)} mm` : ''}</small></td>
              <td><img src={img(d.symbol)} alt={skyName(d.symbol)} width="52" height="52" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default function Home({ forecast, now, warnings, advice, requests, onAsk, favourite, onFavourite, onRefresh, refreshed, background, active, greet }) {
  const talk = (topic) => ({ text: advice[topic], request: requests[topic], onAsk: () => onAsk(topic), active })
  return (
    <div className="vs-screen vs-home">
      <div className="vs-sky" style={{ backgroundImage: `url(${img(`bg-${background}`)})` }} />
      <div className="vs-stack">
        <Current forecast={forecast} now={now} favourite={favourite} onFavourite={onFavourite} onRefresh={onRefresh} refreshed={refreshed} />
        <SpeakingPraktisk greet={greet} {...talk('now')} />
        <Warnings key={forecast.place.id} warnings={warnings} place={forecast.place} />
        <Hours key={`hours-${forecast.place.id}`} hours={forecast.next24} />
        <SpeakingPraktisk small {...talk('day')} />
        <Details forecast={forecast} now={now} />
        <Week days={forecast.week} />
        <SpeakingPraktisk small {...talk('week')} />
      </div>
    </div>
  )
}
