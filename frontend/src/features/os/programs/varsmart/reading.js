// What Mr. Praktisk sees before he opens his mouth: which of the many kinds of weather this is,
// what to wear in it, and what is about to change. No words here, only names of things to say.

/** How cold or warm it feels, by the wind chill the weather services use when they have not said. */
export function feelsOf({ temp, wind, feels }) {
  if (Number.isFinite(feels)) return feels
  if (temp > 10 || wind < 1.4) return temp
  const v = (wind * 3.6) ** 0.16
  return 13.12 + 0.6215 * temp - 11.37 * v + 0.3965 * temp * v
}

const WINDY = 8
const isWet = (h) => h.rain >= 0.1
const isOpen = (h) => h.cloud < 45 || /^(clearsky|fair)/.test(h.symbol ?? '')
const isDark = (h) => h.sky !== 'day'
const bandOf = (t) => (t < 3 ? 'cold' : t < 10 ? 'chilly' : t < 18 ? 'mild' : t < 26 ? 'warm' : 'hot')

/** Weather that can hurt somebody, the worst first, or null. `icy` is from a warning in force. */
export function dangerOf(h, icy) {
  const feels = feelsOf(h)
  const wet = isWet(h)
  if (h.wind >= 20 || h.gust >= 28) return 'storm'
  if (wet && h.kind === 'snow' && h.wind >= 10.8) return 'blizzard'
  if (h.thunder) return 'thunder'
  if (feels <= -27) return 'deadlycold'
  if (feels >= 38 || h.temp >= 36) return 'deadlyheat'
  if (wet && h.kind === 'rain' && h.rain >= 7.6) return 'downpour'
  if (icy || (wet && h.kind !== 'snow' && h.temp <= 0)) return 'ice'
  return null
}

/** The one of all the kinds of weather that fits this hour best. */
export function situationOf(h) {
  const windy = h.wind >= WINDY
  if (isWet(h)) {
    if (h.kind === 'snow') return windy ? 'windysnow' : h.rain >= 1.5 ? 'heavysnow' : h.temp > -1 ? 'wetsnow' : 'snow'
    if (h.kind === 'sleet') return 'sleet'
    if (windy) return 'rainwindy'
    if (h.temp <= 4.5) return 'raincold'
    if (h.rain < 0.3) return 'drizzle'
    if (/showers/.test(h.symbol ?? '')) return 'showers'
    return h.temp >= 17 ? 'warmrain' : 'rain'
  }
  if (h.fog) return h.temp < 4 ? 'fogcold' : 'fog'
  if (feelsOf(h) <= -12) return 'deepcold'
  const band = bandOf(h.temp)
  if (windy && band !== 'hot') return `${band}wind`
  if (h.temp >= 21 && h.humidity >= 78) return 'muggy'
  if (isDark(h)) return isOpen(h) ? `${band}night` : band === 'hot' ? 'hotgrey' : 'cloudynight'
  return `${band}${isOpen(h) ? 'sun' : 'grey'}`
}

/** What to put on for an hour. `dusk` asks for something that can be seen, when it is dark. */
export function wearOf(h, dusk) {
  const feels = feelsOf(h)
  const windy = h.wind >= WINDY
  if (isWet(h)) {
    if (h.kind === 'snow') return 'snow'
    if (h.kind === 'sleet' || h.temp < 5) return 'coldwet'
    return windy ? 'windyrain' : h.temp >= 17 ? 'warmrain' : 'rain'
  }
  if (feels <= -12) return 'deepcold'
  if (dusk && isDark(h) && feels < 17) return 'dark'
  if (feels < 3) return windy ? 'coldwind' : 'cold'
  if (feels < 10) return windy ? 'chillywind' : 'chilly'
  if (feels < 17) return 'mild'
  if (isDark(h)) return h.temp >= 23 && (h.clock >= 21 || h.clock < 5) ? 'hotnight' : 'warm'
  if (h.temp >= 26) return 'hot'
  return isOpen(h) && (h.uv ?? 3) >= 3 ? 'sun' : 'warm'
}

const AHEAD = 12

/**
 * What will be different within half a day, the most important first:
 * `{ key, at }`, where `at` is the hour it happens in.
 */
export function changesOf(hours) {
  const now = hours[0]
  const ahead = hours.slice(1, AHEAD + 1)
  const found = []
  const add = (key, at) => { if (at) found.push({ key, at }) }
  /** The first hour that is so and stays so for three. */
  const settles = (test) => ahead.find((_, i) => i + 3 <= ahead.length && ahead.slice(i, i + 3).every(test))

  if (!now.thunder) add('thunderLater', ahead.find((h) => h.thunder))
  if (now.wind < 17) add('stormLater', ahead.find((h) => h.wind >= 20))
  if (now.temp > 0.5) {
    const i = ahead.findIndex((h) => h.temp <= -0.5)
    if (i >= 0 && [now, ...ahead.slice(0, i)].some((h) => isWet(h) && h.kind !== 'snow')) add('freezes', ahead[i])
  }
  if (isWet(now)) add(now.kind === 'snow' ? 'snowStops' : 'rainStops', settles((h) => !isWet(h)))
  else {
    const first = ahead.find((h) => h.rain >= 0.2)
    if (first) add({ snow: 'snowStarts', sleet: 'sleetStarts', rain: 'rainStarts' }[first.kind], first)
  }
  if (now.wind < WINDY) add('windier', ahead.find((h) => h.wind >= Math.max(10, now.wind + 4) && h.wind < 20))
  else add('calmer', settles((h) => h.wind <= Math.min(5.5, now.wind - 4)))
  const coldest = ahead.reduce((a, b) => (b.temp < a.temp ? b : a), now)
  const warmest = ahead.reduce((a, b) => (b.temp > a.temp ? b : a), now)
  if (now.temp - coldest.temp >= 5) add('colder', coldest)
  else if (warmest.temp - now.temp >= 5) add('warmer', warmest)
  if (!isWet(now) && !now.fog && !found.some((c) => /Starts/.test(c.key))) {
    if (isOpen(now)) add('clouds', settles((h) => h.cloud > 75))
    else if (now.cloud > 75) add('clears', settles((h) => h.cloud < 35 && !isWet(h)))
  }
  return found
}

/** Which part of the day and week the visitor is in, for a greeting and a remark. */
export function momentOf(date) {
  const h = date.getHours()
  const day = date.getDay()
  const free = day === 0 || day === 6
  const greeting = h < 5 || h >= 22 ? 'night' : h < 8 ? 'early' : h < 11 ? 'morning' : h < 14 ? 'midday' : h < 17 ? 'afternoon' : 'evening'
  const remark = greeting === 'morning' ? (free ? 'weekendMorning' : 'weekdayMorning')
    : greeting === 'afternoon' ? (free ? 'weekendAfternoon' : 'weekdayAfternoon')
      : greeting === 'evening' ? (day === 5 ? 'fridayEvening' : day === 0 ? 'sundayEvening' : day === 6 ? null : 'weekdayEvening')
        : greeting
  return { greeting, remark }
}
