// Invented weather, for when the real one cannot be reached: the same every time it is asked for
// the same place and hour. The real forecast in live.js has the same shape.
// Everything on screen is derived from one series of hours, so the numbers cannot disagree.
import { DAY_MS, clockAt, dayAt, elevation, offsetOf, sunTimes } from './sun.js'

const HOUR_MS = 3_600_000

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Smooth noise from 0 to 1 along time, changing about every `span` hours. */
function noise(key, hour, span) {
  const x = hour / span
  const i = Math.floor(x)
  const f = x - i
  const a = hash(`${key}:${i}`)
  return a + (hash(`${key}:${i + 1}`) - a) * f * f * (3 - 2 * f)
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const round1 = (v) => Math.round(v * 10) / 10 + 0 // never "-0"

/** Mean temperature of the season, from latitude, coast and height. */
function seasonal(place, day) {
  const { coast = 0.5, alt = 0 } = place
  const north = Math.max(50, Math.abs(place.lat)) - 58
  const january = 4 - north * 0.42 - (1 - coast) * 11 - alt * 0.006
  const july = 18.2 - north * 0.5 + (1 - coast) * 1.8 - coast - alt * 0.006
  // Nearer the equator it is warmer and all months grow alike; south of it the seasons are turned round.
  const far = Math.min(1, Math.abs(place.lat) / 50)
  const mean = 27 + ((january + july) / 2 - 27) * far ** 1.5
  const swing = ((july - january) / 2) * far * (place.lat < 0 ? -1 : 1)
  const dayOfYear = (day % 365.2425 + 365.2425) % 365.2425
  return mean + swing * Math.cos((2 * Math.PI * (dayOfYear - 200)) / 365.2425)
}

/**
 * Now and then a low comes in over one part of the country, so that there is usually
 * something to warn about somewhere. 0 to 1.
 */
function storminess(place, hour) {
  const block = Math.floor(hour / 72)
  const at = (n) => {
    const centre = 58 + hash(`low-lat:${n}`) * 14
    const strength = 0.6 + hash(`low-power:${n}`) * 0.4
    return strength * Math.exp(-(((place.lat - centre) / 2.5) ** 2))
  }
  const f = hour / 72 - block
  return at(block) * Math.sin(Math.PI * f)
}

/** One hour of weather. `hour` counts whole hours since 1970, UTC. */
function hourAt(at, hour) {
  const place = { coast: 0.5, ...at }
  const ms = hour * HOUR_MS
  const day = hour / 24
  // Neighbours share their weather, and differ by what the land does to it.
  const key = place.near ?? place.id
  const low = storminess(place, hour)
  const winter = 0.5 + 0.5 * Math.cos((2 * Math.PI * ((day % 365.2425) - 15)) / 365.2425)

  const air = noise(`${key}:air`, hour, 60) - 0.5
  const front = noise(`${key}:cloud`, hour, 30) * 0.65 + noise(`${key}:patch`, hour, 7) * 0.35
  const cloud = clamp((front - 0.5) * 2.4 + 0.45 + place.coast * 0.12 + low * 0.55, 0, 1)

  const clock = clockAt(place, ms)
  const light = sunTimes(place, Math.floor(day)).hours / 24
  const swing = (0.5 + 4.5 * Math.min(light, 0.7)) * (1 - 0.55 * cloud) * (1.25 - place.coast * 0.7)
  // Mild, grey winter weather off the sea; in summer cloud takes the heat away.
  const blanket = (cloud - 0.5) * (winter * 7 - 3) * (1 - place.coast * 0.6)
  const temp = round1(seasonal(place, day) + air * (5 + 7 * (1 - place.coast))
    + swing * Math.cos((2 * Math.PI * (clock - 15)) / 24) + blanket)

  const gustiness = noise(`${key}:wind`, hour, 18) * 0.7 + noise(`${key}:gust`, hour, 4) * 0.3
  const wind = round1(Math.max(0.1, gustiness ** 2 * (6 + place.coast * 9) * (0.8 + winter * 0.45) + low ** 2 * (10 + place.coast * 9) - 0.4))
  const direction = Math.round(noise(`${key}:dir`, hour, 40) * 720 + 90) % 360

  const wetness = 1.3 + place.coast * 2.4
  const soak = Math.max(0, cloud - 0.68) * noise(`${key}:wet`, hour, 9) * wetness * (1 + low * 2.2)
  const rain = soak < 0.1 ? 0 : round1(soak)
  const kind = temp <= 0.3 ? 'snow' : temp <= 1.8 ? 'sleet' : 'rain'
  const thunder = kind === 'rain' && rain > 1.5 && temp > 13 && hash(`${key}:bolt:${Math.floor(hour / 6)}`) > 0.6
  const fog = !rain && wind < 2.5 && cloud > 0.4 && noise(`${key}:fog`, hour, 11) > 0.74

  const up = elevation(place, ms + HOUR_MS / 2)
  const sky = up > -0.83 ? 'day' : up > -9 && sunTimes(place, Math.floor(day)).kind === 'polar' ? 'polartwilight' : 'night'

  return { hour, clock, temp, wind, direction, cloud: Math.round(cloud * 100), rain, kind, thunder, fog, sky, symbol: symbolOf({ cloud, rain, kind, thunder, fog, sky }) }
}

function symbolOf({ cloud, rain, kind, thunder, fog, sky }) {
  const dark = sky === 'day' ? 'day' : 'night'
  if (thunder) return `rainshowersandthunder_${dark}`
  if (rain) {
    if (kind === 'sleet') return 'sleet'
    if (cloud < 0.82 && rain < 1.5) return `${kind === 'snow' ? 'snow' : 'rain'}showers_${dark}`
    const weight = rain < 0.6 ? 'light' : rain > 2.5 ? 'heavy' : ''
    return `${weight}${kind}`
  }
  if (fog) return 'fog'
  if (cloud < 0.15) return `clearsky_${sky}`
  if (cloud < 0.4) return `fair_${sky}`
  if (cloud < 0.72) return `partlycloudy_${sky}`
  return 'cloudy'
}

/** The whole UTC hours that begin on one calendar day at a place (23 to 25 of them when the clocks move). */
function hoursOfDay(place, day) {
  const first = Math.floor((day * DAY_MS) / HOUR_MS) - Math.round(offsetOf(place.tz, day * DAY_MS))
  const hours = []
  for (let h = first - 2; h < first + 27; h++) if (dayAt(place, h * HOUR_MS) === day) hours.push(h)
  return hours
}

/** One day out of its hours. An hour that stands for several of them says so in `span`. */
export function summary(day, hours) {
  const rain = round1(hours.reduce((sum, h) => sum + h.rain, 0))
  const rate = (h) => h.rain / (h.span ?? 1)
  // The symbol is for the daytime: wet if it rains much at all, otherwise the middle of the day's sky.
  const light = hours.filter((h) => h.clock >= 8 && h.clock <= 20)
  const daytime = light.length ? light : hours
  const wettest = daytime.reduce((a, b) => (rate(b) > rate(a) ? b : a))
  const typical = [...daytime].sort((a, b) => a.cloud - b.cloud)[daytime.length >> 1]
  const symbol = (rain >= 1 && wettest.rain ? wettest : typical.rain ? daytime.find((h) => !h.rain) ?? typical : typical).symbol
  return { day, hours, high: Math.max(...hours.map((h) => h.high ?? h.temp)), low: Math.min(...hours.map((h) => h.low ?? h.temp)), rain, wind: Math.max(...hours.map((h) => h.wind)), symbol }
}

const dayOf = (place, day) => summary(day, hoursOfDay(place, day).map((h) => hourAt(place, h)))

/** Everything the app shows for one place at one moment. */
export function forecast(place, ms) {
  const nowHour = Math.floor(ms / HOUR_MS)
  const today = dayAt(place, ms)
  const week = Array.from({ length: 7 }, (_, i) => dayOf(place, today + i))
  const next24 = Array.from({ length: 24 }, (_, i) => hourAt(place, nowHour + i))
  return { place, now: next24[0], next24, today: week[0], week, sun: sunTimes(place, today) }
}
