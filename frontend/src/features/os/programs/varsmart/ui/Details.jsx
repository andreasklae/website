import { img } from '../assets'
import { hourTime, windName } from '../format'
import { norwayOffset } from '../sun'

const RAIN_WORDS = { rain: ['Rain', 'It’s raining', 'rain'], snow: ['Snow', 'It’s snowing', 'snow'], sleet: ['Sleet', 'It’s sleeting', 'sleet'] }

function Rain({ hour }) {
  const [title, falling, noun] = RAIN_WORDS[hour.rain ? hour.kind : 'rain']
  const [icon, label] = !hour.rain ? ['no', 'No rain']
    : hour.rain <= 2.5 ? ['light', `Light ${noun}`] : hour.rain <= 7.6 ? ['moderate', falling] : ['heavy', 'It’s pouring down!']
  return (
    <section className="vs-glass vs-card">
      <h2>{title}</h2>
      <img src={img(`icon-${icon}`)} alt="" width="84" height="84" />
      <p>{label}</p>
      <p className="vs-figure">{hour.rain.toFixed(1)} mm</p>
    </section>
  )
}

function Sun({ sun, now }) {
  const clock = (((now / 3_600_000 + norwayOffset(now)) % 24) + 24) % 24
  const rising = sun.kind === 'normal' && (clock < sun.rise || clock > sun.set)
  const [icon, label, figure] = sun.kind === 'polar' ? ['sunset', 'Polar night', 'No sunrise']
    : sun.kind === 'midnight' ? ['sunrise', 'Midnight sun', 'No sunset']
      : rising ? ['sunrise', 'Sunrise', hourTime(sun.rise)] : ['sunset', 'Sunset', hourTime(sun.set)]
  return (
    <section className="vs-glass vs-card">
      <h2>Sun</h2>
      <img src={img(`icon-${icon}`)} alt="" width="84" height="84" />
      <p>{label}</p>
      <p className="vs-figure">{figure}</p>
    </section>
  )
}

function Wind({ hour }) {
  const w = hour.wind
  const [icon, label] = w < 0.5 ? ['nowind', 'Completely still!'] : w <= 5.5 ? ['lightwind', 'Light wind']
    : w <= 10.7 ? ['moderatewind', 'It’s windy'] : w <= 17.1 ? ['strongwind', 'Strong wind'] : ['extremewind', 'Extreme wind!']
  return (
    <section className="vs-glass vs-card">
      <h2>Wind</h2>
      <div className="vs-wind">
        <div><img src={img(`icon-${icon}`)} alt="" width="92" height="92" /><p>{label}</p></div>
        <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={`Compass: ${windName(hour.direction)} wind`}>
          <circle cx="56" cy="56" r="53" fill="none" stroke="#000" strokeWidth="4" />
          <g fontSize="15" textAnchor="middle"><text x="56" y="21">N</text><text x="97" y="61">E</text><text x="56" y="101">S</text><text x="15" y="61">W</text></g>
          {/* The arrow points where the wind is going. */}
          <path d="M56 29l12 17h-8v35h-8V46h-8z" transform={`rotate(${hour.direction + 180} 56 56)`} />
        </svg>
      </div>
      <p className="vs-figure">{w.toFixed(1)} m/s {windName(hour.direction)}</p>
    </section>
  )
}

export default function Details({ forecast, now }) {
  return (
    <div className="vs-details">
      <Rain hour={forecast.now} />
      <Sun sun={forecast.sun} now={now} />
      <Wind hour={forecast.now} />
    </div>
  )
}
