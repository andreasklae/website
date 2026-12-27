import { useRef, useState } from 'react'
import { img } from '../assets'
import { clockTime, degrees, hourTime, pictureOf, skyName, weekday } from '../format'
import Icon from './Icon'
import SpeakingPraktisk, { Praktisk } from './MrPraktisk'
import Warning from './Warning'
import Details from './Details'

/** Where the numbers come from, and how fresh they are. */
function Source({ source, fetched, place }) {
  if (source === 'demo') return <p className="vs-source vs-demo"><strong>Demo weather.</strong> The real forecast can’t be reached just now, so this one is invented.</p>
  if (source === 'old') return <p className="vs-source">Offline. This is the forecast from {clockTime(fetched, place.tz)}.</p>
  return null
}

function Current({ forecast, source, fetched, now, favourite, onFavourite, onRefresh, refreshed }) {
  const { place, now: hour, next24 } = forecast
  // Of the next day and night: late in the evening there is next to nothing left of today.
  const temps = next24.map((h) => h.temp)
  return (
    <section className="vs-glass vs-current" aria-label={`Weather in ${place.name} now`}>
      <header>
        <div>
          <h1>{place.name}</h1>
          <p><Icon name="history" size={18} /> {clockTime(now, place.tz)}{place.id === 'me' && <><Icon name="pin" size={18} /> My position</>}</p>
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
            <span className="vs-high"><Icon name="up" size={18} /></span><span aria-label="High in the next 24 hours">{degrees(Math.max(...temps))}</span>
            <span className="vs-low"><Icon name="down" size={18} /></span><span aria-label="Low in the next 24 hours">{degrees(Math.min(...temps))}</span>
          </p>
        </div>
        <img className="vs-symbol" src={img(pictureOf(hour.symbol))} alt={skyName(hour.symbol)} width="100" height="100" />
      </div>
      <Source source={source} fetched={fetched} place={place} />
    </section>
  )
}

function Warnings({ warnings, place, alerts }) {
  const [page, setPage] = useState(0)
  if (!warnings.length) {
    return (
      <section className="vs-glass vs-calm">
        {place.abroad ? <><strong>Warnings are for Norway only</strong><p>Look to the weather service there for {place.name}.</p></>
          : alerts === 'waiting' ? <p>Looking for warnings...</p>
            : alerts === 'missing' ? <><strong>Can’t reach the warnings</strong><p>There may be some near {place.name}. Try again in a while.</p></>
              : <><strong>No warnings</strong><p>Nothing to worry about near {place.name}.</p></>}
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
            <span>{hourTime(h.clock)}</span>
            <img src={img(pictureOf(h.symbol))} alt={skyName(h.symbol)} width="72" height="72" />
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
      <div className="vs-heading"><h2 className="vs-glass">The coming days</h2></div>
      <table className="vs-glass vs-week">
        <thead><tr><th>Day</th><th>High / low</th><th>Weather</th></tr></thead>
        <tbody>
          {days.map((d, i) => (
            <tr key={d.day}>
              <th scope="row">{i ? weekday(d.day).slice(0, 3) : 'Today'}</th>
              <td>{Math.round(d.high) + 0}° <small>/ {Math.round(d.low) + 0}°</small><small className="vs-wet">{d.rain ? `${d.rain.toFixed(1)} mm` : ''}</small></td>
              <td><img src={img(pictureOf(d.symbol))} alt={skyName(d.symbol)} width="52" height="52" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default function Home({ place, forecast, source, fetched, now, warnings, alerts, advice, requests, onAsk, favourite, onFavourite, onRefresh, refreshed, background, active, greet }) {
  const talk = (topic) => ({ text: advice[topic], request: requests[topic], onAsk: () => onAsk(topic), active })
  return (
    <div className="vs-screen vs-home">
      <div className="vs-sky" style={{ backgroundImage: `url(${img(`bg-${background}`)})` }} />
      {!forecast ? (
        <div className="vs-stack vs-waiting" role="status">
          <Praktisk pose="think" />
          <p className="vs-glass vs-calm">Fetching the weather for {place.name}...</p>
        </div>
      ) : (
        <div className="vs-stack">
          <Current forecast={forecast} source={source} fetched={fetched} now={now} favourite={favourite} onFavourite={onFavourite} onRefresh={onRefresh} refreshed={refreshed} />
          <SpeakingPraktisk key={`now-${place.id}`} greet={greet} {...talk('now')} />
          <Warnings key={place.id} warnings={warnings} place={place} alerts={alerts} />
          <Hours key={`hours-${place.id}`} hours={forecast.next24} />
          <SpeakingPraktisk small {...talk('day')} />
          <Details forecast={forecast} now={now} />
          <Week days={forecast.week} />
          <SpeakingPraktisk small {...talk('week')} />
          {source !== 'demo' && (
            <p className="vs-glass vs-credit">
              Weather{place.abroad ? '' : ' and warnings'} from <a href="https://api.met.no/" target="_blank" rel="noopener noreferrer">MET Norway</a>, adapted
              (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>). Fetched {clockTime(fetched, place.tz)}.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
