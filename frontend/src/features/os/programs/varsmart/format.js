import { norwayOffset, offsetOf } from './sun.js'

export const degrees = (t) => `${t.toFixed(1)}°C`

/** A moment as clock time, in Norway unless told otherwise. */
export const clockTime = (ms, zone) => new Date(ms + offsetOf(zone, ms) * 3_600_000).toISOString().slice(11, 16)

/** Hours as a decimal number, as sunrise and sunset come. */
export const hourTime = (h) => {
  const minutes = Math.round(h * 60) % 1440
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** `day` counts days since 1970, which was a Thursday. */
export const weekday = (day) => WEEKDAYS[(day + 4) % 7]

export const dateTime = (ms) => {
  const d = new Date(ms + norwayOffset(ms) * 3_600_000)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${clockTime(ms)}`
}

const POINTS = ['Northerly', 'Northeasterly', 'Easterly', 'Southeasterly', 'Southerly', 'Southwesterly', 'Westerly', 'Northwesterly']
/** Winds are named after where they come from. */
export const windName = (from) => POINTS[Math.round(from / 45) % 8]

const SKIES = { clearsky: 'Clear sky', fair: 'Fair', partlycloudy: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog' }

/** What a weather symbol says. The names are MET Norway's, a couple of them with a letter too many. */
export function partsOf(symbol) {
  const [base, sky = 'day'] = symbol.split('_')
  return {
    base, sky,
    kind: base.includes('snow') ? 'snow' : base.includes('sleet') ? 'sleet' : base.includes('rain') ? 'rain' : null,
    weight: base.startsWith('light') ? 'light' : base.startsWith('heavy') ? 'heavy' : '',
    showers: base.includes('showers'), thunder: base.includes('thunder'),
  }
}

export function skyName(symbol) {
  const { base, kind, weight, showers, thunder } = partsOf(symbol)
  if (!kind) return SKIES[base] ?? 'Weather'
  const text = `${weight} ${kind}${showers ? ' showers' : ''}${thunder ? ' and thunder' : ''}`.trim()
  return text[0].toUpperCase() + text.slice(1)
}

/** The picture for a symbol: there are fewer pictures than kinds of weather. */
export function pictureOf(symbol) {
  const { base, sky, kind, weight, showers, thunder } = partsOf(symbol)
  const dark = sky === 'day' ? 'day' : 'night'
  if (!kind) return base === 'cloudy' || base === 'fog' ? base : `${base}_${sky}`
  if (thunder) return `rainshowersandthunder_${dark}`
  if (kind === 'sleet') return 'sleet'
  return showers ? `${kind}showers_${dark}` : `${weight}${kind}`
}
