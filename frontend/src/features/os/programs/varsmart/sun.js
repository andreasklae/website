// Sunrise, sunset and the height of the sun, after NOAA's solar equations.
// Days are counted as whole days since 1970 and hours are UTC unless said otherwise.
const RAD = Math.PI / 180
export const DAY_MS = 86_400_000

const lastSunday = (year, month) => {
  const d = new Date(Date.UTC(year, month + 1, 0))
  return d.getTime() - d.getUTCDay() * DAY_MS
}

/** Hours ahead of UTC in Norway at a moment: summer time runs from March to October. */
export function norwayOffset(ms) {
  const year = new Date(ms).getUTCFullYear()
  return ms >= lastSunday(year, 2) + 3_600_000 && ms < lastSunday(year, 9) + 3_600_000 ? 2 : 1
}

const zones = new Map()
/** Hours ahead of UTC in a time zone at a moment. India and others are half an hour off the rest. */
export function offsetOf(zone = 'Europe/Oslo', ms) {
  if (zone === 'Europe/Oslo') return norwayOffset(ms)
  const quarter = Math.floor(ms / 900_000) * 900_000
  try {
    if (!zones.has(zone)) {
      zones.set(zone, new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }))
    }
    const at = Object.fromEntries(zones.get(zone).formatToParts(quarter).map((p) => [p.type, Number(p.value)]))
    return (Date.UTC(at.year, at.month - 1, at.day, at.hour, at.minute) - quarter) / 3_600_000
  } catch {
    return 0
  }
}

/** The calendar day at a place, counted from 1970, that a moment falls on. */
export const dayAt = (place, ms) => Math.floor((ms + offsetOf(place.tz, ms) * 3_600_000) / DAY_MS)
/** The hour of the clock there, from 0 up to 24. */
export const clockAt = (place, ms) => (((ms / 3_600_000 + offsetOf(place.tz, ms)) % 24) + 24) % 24

function solar(ms) {
  const t = (ms / DAY_MS + 2440587.5 - 2451545) / 36525
  const l = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360
  const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD
  const c = Math.sin(m) * (1.914602 - t * 0.004817) + Math.sin(2 * m) * 0.019993 + Math.sin(3 * m) * 0.000289
  const omega = (125.04 - 1934.136 * t) * RAD
  const lambda = (l + c - 0.00569 - 0.00478 * Math.sin(omega)) * RAD
  const eps = (23.439291 - t * 0.0130042 + 0.00256 * Math.cos(omega)) * RAD
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda))
  const e = 0.016708634 - t * 0.000042037
  const y = Math.tan(eps / 2) ** 2
  const L = l * RAD
  // equation of time, in minutes
  const eot = 4 / RAD * (y * Math.sin(2 * L) - 2 * e * Math.sin(m) + 4 * e * y * Math.sin(m) * Math.cos(2 * L)
    - 0.5 * y * y * Math.sin(4 * L) - 1.25 * e * e * Math.sin(2 * m))
  return { decl, eot }
}

/** Degrees above the horizon. */
export function elevation(place, ms) {
  const { decl, eot } = solar(ms)
  const minutes = ((ms % DAY_MS) / 60_000 + eot + 4 * place.lon + 1440) % 1440
  const angle = (minutes / 4 - 180) * RAD
  const lat = place.lat * RAD
  return Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(angle)) / RAD
}

/**
 * Rise and set on one day, as hours of the clock at the place, and how long the sun is up.
 * `kind` is 'midnight' when it never sets and 'polar' when it never rises.
 */
export function sunTimes(place, day) {
  const noonMs = day * DAY_MS + (720 - 4 * place.lon) * 60_000
  const { decl, eot } = solar(noonMs)
  const lat = place.lat * RAD
  const cos = (Math.sin(-0.833 * RAD) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl))
  if (cos < -1) return { kind: 'midnight', rise: null, set: null, hours: 24 }
  if (cos > 1) return { kind: 'polar', rise: null, set: null, hours: 0 }
  const half = Math.acos(cos) / RAD / 15
  const noon = (720 - 4 * place.lon - eot) / 60 + offsetOf(place.tz, noonMs)
  return { kind: 'normal', rise: (noon - half + 24) % 24, set: (noon + half) % 24, hours: half * 2 }
}
