// The real thing: forecasts and warnings from MET Norway, place names from Open-Meteo and
// BigDataCloud. All are free, need no key and let a page ask them directly.
//
// MET's terms (https://api.met.no/doc/TermsOfService) decide much of what is here: nothing is asked
// for again before it has expired, positions are rounded, requests carry no headers of their own,
// and nothing is fetched while the app is not in use. Should the site get much traffic, they want a
// caching server in between.

import { partsOf } from './format.js'
import { DAY_MS, clockAt, dayAt, elevation, sunTimes } from './sun.js'
import { keep, recall } from './store.js'
import { summary } from './weather.js'
import { LEVELS } from './warnings.js'

const HOUR_MS = 3_600_000
const MET = 'https://api.met.no/weatherapi'
const STORE = 'klabos-varsmart-met'
/** Never ask again sooner than this, whatever the answer said. */
const LEAST_MS = 10 * 60_000
/** After a failure. */
const RETRY_MS = 30_000
/** A forecast fetched longer ago than this is said to be old. */
export const OLD_MS = 3 * HOUR_MS
const KEPT_PLACES = 12

/** About a kilometre: enough for weather, and not where anybody lives. */
export const rounded = (degrees) => Math.round(degrees * 100) / 100

async function get(url, signal) {
  const timeout = AbortSignal.timeout(9000)
  const answer = await fetch(url, { credentials: 'omit', signal: signal && AbortSignal.any ? AbortSignal.any([signal, timeout]) : signal ?? timeout })
  if (!answer.ok) throw new Error(`${answer.status} from ${new URL(url).host}`)
  return { body: await answer.json(), expires: Date.parse(answer.headers.get('expires')) || 0 }
}

// --- forecasts

/** MET's answer cut down to what is shown: one short row for each hour, and later for each six. */
export function seriesOf(body) {
  return body.properties.timeseries.flatMap(({ time, data }) => {
    const next = data.next_1_hours ?? data.next_6_hours
    const at = data.instant.details
    if (!next?.summary?.symbol_code || !Number.isFinite(at.air_temperature)) return []
    return [{
      hour: Date.parse(time) / HOUR_MS, span: data.next_1_hours ? 1 : 6,
      temp: at.air_temperature, feels: at.apparent_air_temperature, wind: at.wind_speed ?? 0, gust: at.wind_speed_of_gust,
      direction: at.wind_from_direction ?? 0, cloud: at.cloud_area_fraction ?? 50, humidity: at.relative_humidity,
      uv: at.ultraviolet_index_clear_sky, rain: next.details?.precipitation_amount ?? 0, symbol: next.summary.symbol_code,
      ...(data.next_1_hours ? {} : { high: next.details?.air_temperature_max, low: next.details?.air_temperature_min }),
    }]
  })
}

/** A day is drawn by daylight, also when what is left of it is dark. */
const byDay = (day) => ({ ...day, symbol: day.symbol.replace('_night', '_day') })

/** Everything the app shows for one place, or null when the rows no longer reach a day ahead. */
export function forecastFrom(series, place, ms) {
  const nowHour = Math.floor(ms / HOUR_MS)
  const hours = series.filter((h) => h.hour >= nowHour).map((h) => {
    const { kind, thunder, base } = partsOf(h.symbol)
    return {
      ...h, clock: clockAt(place, h.hour * HOUR_MS), kind: kind ?? (h.temp <= 0.3 ? 'snow' : 'rain'), thunder, fog: base === 'fog',
      sky: elevation(place, (h.hour + 0.5) * HOUR_MS) > -0.83 ? 'day' : 'night',
    }
  })
  const next24 = hours.filter((h) => h.span === 1).slice(0, 24)
  if (next24.length < 24 || next24[0].hour !== nowHour) return null
  const today = dayAt(place, ms)
  const week = Array.from({ length: 7 }, (_, i) => hours.filter((h) => dayAt(place, h.hour * HOUR_MS) === today + i))
    .flatMap((list, i) => (list.length ? [byDay(summary(today + i, list))] : []))
  return { place, now: next24[0], next24, today: week[0], week, sun: sunTimes(place, today) }
}

// --- warnings

const TYPES = { wind: 'wind', gale: 'wind', ice: 'ice', icing: 'ice', lightning: 'thunder', rain: 'rain', rainFlood: 'rain', snow: 'snow', blowingSnow: 'snow', forestFire: 'fire' }

export function warningsFrom(body) {
  return body.features.flatMap(({ properties: p, geometry, when }, i) => {
    const level = (p.riskMatrixColor ?? '').toLowerCase()
    const [from, to] = (when?.interval ?? []).map((t) => Date.parse(t) / HOUR_MS)
    if (!LEVELS.includes(level) || !geometry?.coordinates || !(from < to)) return []
    const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
    return [{
      id: `${p.id}-${i}`, type: TYPES[p.event] ?? 'other', level, title: p.eventAwarenessName ?? 'Weather warning', area: p.area ?? 'Norway',
      from, to, text: p.description?.trim() ?? '', advice: p.instruction?.trim() ?? '', sea: p.geographicDomain === 'marine',
      rings: polygons.flat().map((ring) => ring.map(([lon, lat]) => [rounded(lon), rounded(lat)])),
    }]
  }).sort((a, b) => a.sea - b.sea || LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) || a.from - b.from)
}

// --- keeping and asking

const saved = recall(STORE)
/** key: { at, expires, data }. The warnings are in here too, under their own key. */
const kept = new Map(Object.entries(saved && typeof saved === 'object' ? saved : {}).filter(([, v]) => v && Number.isFinite(v.at) && Array.isArray(v.data)))
const failed = new Map()
const asking = new Map()
const listeners = new Set()
let version = 0

const changed = () => { version++; listeners.forEach((f) => f()) }
export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f) }
export const versionNow = () => version

const ALERTS = 'alerts'
const keyOf = (place) => `${rounded(place.lat)},${rounded(place.lon)}`

function ask(key, url, read) {
  const now = Date.now()
  if (asking.has(key) || kept.get(key)?.expires > now || now - (failed.get(key) ?? 0) < RETRY_MS) return
  asking.set(key, get(url).then(({ body, expires }) => {
    kept.delete(key)
    kept.set(key, { at: Date.now(), expires: Math.max(expires, Date.now() + LEAST_MS), data: read(body) })
    const places = [...kept.keys()].filter((k) => k !== ALERTS)
    places.slice(0, Math.max(0, places.length - KEPT_PLACES)).forEach((k) => kept.delete(k))
    failed.delete(key)
    keep(STORE, Object.fromEntries(kept))
  }).catch(() => { failed.set(key, Date.now()) }).finally(() => { asking.delete(key); changed() }))
}

export const askForecast = (place) => ask(keyOf(place), `${MET}/locationforecast/2.0/complete?lat=${rounded(place.lat)}&lon=${rounded(place.lon)}`, seriesOf)
export const askWarnings = () => ask(ALERTS, `${MET}/metalerts/2.0/current.json?lang=en`, warningsFrom)

/** `{ forecast, source, at }`: source is live, old, waiting or missing, and there is a forecast with the first two. */
export function liveForecast(place, ms) {
  const key = keyOf(place)
  const have = kept.get(key)
  const forecast = have && forecastFrom(have.data, place, ms)
  if (forecast) return { forecast, at: have.at, source: ms - have.at > OLD_MS ? 'old' : 'live' }
  return { forecast: null, source: failed.has(key) && !asking.has(key) ? 'missing' : 'waiting' }
}

/** The same for warnings, those that are over left out. */
export function liveWarnings(ms) {
  const have = kept.get(ALERTS)
  if (have && ms - have.at < DAY_MS / 2) return { warnings: have.data.filter((w) => w.to > ms / HOUR_MS), at: have.at, source: 'live' }
  return { warnings: [], source: failed.has(ALERTS) && !asking.has(ALERTS) ? 'missing' : 'waiting' }
}

// --- places

const zoneHere = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const join = (...names) => [...new Set(names.filter(Boolean))].join(', ')

export function placesFrom(body) {
  return (body.results ?? []).map((r) => ({
    id: `g${r.id}`, name: r.name, region: join(r.admin2 === r.name ? null : r.admin2, r.admin1 === r.name ? null : r.admin1, r.country), lat: r.latitude, lon: r.longitude,
    alt: Math.max(0, r.elevation ?? 0), tz: r.timezone ?? 'UTC', abroad: r.country_code !== 'NO',
  }))
}

export const findPlaces = async (query, signal) => placesFrom((await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=en`, signal)).body)

/** Where the visitor is, by the browser's own question and leave. Rejects as the browser does. */
export const whereAmI = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) { reject(new Error('no geolocation')); return }
  navigator.geolocation.getCurrentPosition(({ coords }) => resolve({ lat: rounded(coords.latitude), lon: rounded(coords.longitude) }), reject, { timeout: 12_000, maximumAge: 600_000 })
})

/** The visitor's position as a place. Without a name for it the position is still good. */
export async function myPlace(before) {
  const at = await whereAmI()
  if (before && before.lat === at.lat && before.lon === at.lon) return before
  // Norwegian names are only spelt in Norwegian when asked for so.
  const nordic = at.lat > 57.5 && at.lon > 4 && at.lon < 32
  let found = {}
  try {
    // Free for exactly this: a visitor's present position, asked from their own browser.
    found = (await get(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${at.lat}&longitude=${at.lon}&localityLanguage=${nordic ? 'nb' : 'en'}`)).body
  } catch { /* It is called "My position" then. */ }
  const inNorway = found.countryCode ? ['NO', 'SJ'].includes(found.countryCode) : zoneHere() === 'Europe/Oslo'
  return { id: 'me', name: found.city || found.locality || 'My position', region: 'My position', ...at, tz: zoneHere(), abroad: !inNorway }
}

/** Whether leave has been given before, so that asking raises no question. */
export async function mayLocate() {
  try { return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted' } catch { return false }
}
