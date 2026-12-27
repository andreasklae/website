import { norwayOffset } from './sun.js'

export const degrees = (t) => `${t.toFixed(1)}°C`

/** A moment as Norwegian clock time. */
export const clockTime = (ms) => new Date(ms + norwayOffset(ms) * 3_600_000).toISOString().slice(11, 16)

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

export const skyName = (symbol) => {
  const name = symbol.split('_')[0]
  const names = {
    clearsky: 'Clear sky', fair: 'Fair', partlycloudy: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog',
    lightrain: 'Light rain', rain: 'Rain', heavyrain: 'Heavy rain', rainshowers: 'Rain showers', rainshowersandthunder: 'Rain and thunder',
    sleet: 'Sleet', lightsnow: 'Light snow', snow: 'Snow', heavysnow: 'Heavy snow', snowshowers: 'Snow showers',
  }
  return names[name]
}
