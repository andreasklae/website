// Mr. Praktisk's side of the conversation. The original sent the weather to a language model; here
// he works out what is going on (reading.js) and puts his sentences together from written lines, each
// kind of which keeps to its own subject, so that any of them can stand together.
import { hourTime } from './format.js'
import { CARE, COMING, MIDNIGHT, MORE, POLAR, SERIOUS, WARNING_COMING, WARNING_NOW } from './lines/serious.js'
import { SITUATIONS } from './lines/situations.js'
import { CHANGES, GREETINGS, REMARKS, WEAR } from './lines/talk.js'
import { changesOf, dangerOf, momentOf, situationOf, wearOf } from './reading.js'
import { dayAt } from './sun.js'

const HOUR_MS = 3_600_000
const KINDS = { ...SITUATIONS, ...MORE }
const TURNS = { ...CHANGES, ...COMING }

const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
/** The line for this turn. Turns that follow each other never get the same one of a pool. */
const pick = (pool, turn, key = '') => pool[(turn + hash(key)) % pool.length]
const fill = (line, words) => line.replace(/\{(\w+)\}/g, (_, key) => words[key])
/** One degree, either side of nought, is not degrees. */
const proper = (text) => text.replace(/(^|[^\d.])(-?1) degrees/g, '$1$2 degree')
const whole = (t) => Math.round(t) + 0

/** When an hour is, seen from another one: "within the hour", "around 16:00", "around 07:00 tomorrow". */
function whenOf(place, at, now) {
  if (at.hour <= now.hour + 1) return 'within the hour'
  const days = dayAt(place, at.hour * HOUR_MS) - dayAt(place, now.hour * HOUR_MS)
  return `around ${hourTime(at.clock)}${days ? ' tomorrow' : ''}`
}

function warningLine(warning, place, now, turn) {
  const days = dayAt(place, warning.from * HOUR_MS) - dayAt(place, now.hour * HOUR_MS)
  const going = warning.from <= now.hour + 1
  return fill(pick(going ? WARNING_NOW : WARNING_COMING, turn), {
    level: warning.level, title: warning.title.toLowerCase(), when: days <= 0 ? 'later today' : days === 1 ? 'tomorrow' : 'in a couple of days',
  })
}

/**
 * The big bubble: a hello now and then, the weather, what is coming, and what to do about it.
 * `date` is the visitor's own time, which is not that of a place on the other side of the world.
 */
export function adviseNow({ place, forecast, warnings, turn, date }) {
  const { now, next24, sun } = forecast
  const here = warnings.filter((w) => !w.km && w.from <= now.hour + 48)
  const icy = here.some((w) => w.type === 'ice' && w.from <= now.hour)
  const danger = dangerOf(now, icy)
  const { greeting, remark } = momentOf(date)
  // Small talk goes by the visitor's clock, and is left out where it is quite another time of day.
  const apart = Math.abs(now.clock - date.getHours() - date.getMinutes() / 60)
  const together = Math.min(apart, 24 - apart) <= 2.5
  const words = { place: place.name, temp: whole(now.temp) }
  const kind = situationOf(now)
  const say = (pool, key, more) => fill(pick(pool[key], turn, key), { ...words, ...more })

  const changes = changesOf(next24)
  // The most important first, and the next one when he is asked again.
  const change = changes.length ? changes[turn % Math.min(2, changes.length)] : null
  const told = change && say(TURNS, change.key, { when: whenOf(place, change.at, now), low: whole(change.at.temp), high: whole(change.at.temp) })
  const light = sun.kind === 'polar' ? pick(POLAR, turn) : sun.kind === 'midnight' ? pick(MIDNIGHT, turn) : null

  const parts = []
  if (danger) {
    parts.push(say(SERIOUS, danger), here.length ? warningLine(here[0], place, now, turn) : told, say(CARE, danger))
  } else {
    if (together && turn % 3 === 0) parts.push(say(GREETINGS, greeting))
    parts.push(say(KINDS, kind), here.length ? warningLine(here[0], place, now, turn) : told ?? light)
    // Dressed for the rain that is nearly here, rather than for the hour before it.
    const dress = change && /Starts$/.test(change.key) && change.at.hour <= now.hour + 4 ? change.at : now
    parts.push(say(WEAR, wearOf(dress, turn % 3 === 1)))
    if (together && remark && !here.length && (!told || turn % 3 === 2)) parts.push(say(REMARKS, remark))
  }
  return proper(parts.filter(Boolean).join(' '))
}

const DAY_OPENERS = ['The short version:', 'Here is how it unfolds:', 'The next 24 hours:', 'So, here’s the plan the sky has made:']
const WEEK_OPENERS = ['The week ahead:', 'For your calendar:', 'Looking further ahead:', 'The week in a nutshell:']

/** How the next 24 hours develop. */
export function adviseDay({ place, forecast, warnings, turn }) {
  const hours = forecast.next24
  const warmest = hours.reduce((a, b) => (b.temp > a.temp ? b : a))
  const coldest = hours.reduce((a, b) => (b.temp < a.temp ? b : a))
  const [high, low] = [whole(warmest.temp), whole(coldest.temp)]
  const at = (h) => (h === hours[0] ? 'now' : whenOf(place, h, hours[0]))
  const wet = hours.filter((h) => h.rain >= 0.1)
  const what = wet.length && wet.every((h) => h.kind === wet[0].kind) ? wet[0].kind : 'rain and snow'
  const count = `${wet.length} ${wet.length === 1 ? 'hour' : 'hours'}`
  const falls = !wet.length ? pick(['It stays dry all the way.', 'Not a drop in sight.', 'Nothing falls from the sky.'], turn)
    : wet[0] === hours[0] ? pick([`There is ${what} now, on and off for ${count} in all.`, `It has begun already, with ${count} of ${what} in all.`], turn)
      : pick([`Expect ${what} ${at(wet[0])}, ${count} of it in all.`, `Look out for ${what} ${at(wet[0])}.`], turn)
  const range = high - low < 2
    ? pick([`Steady, about ${high} degrees throughout.`, `Hardly any change, about ${high} degrees.`], turn)
    : pick([`Between ${low} degrees ${at(coldest)} and ${high} ${at(warmest)}.`, `Warmest ${at(warmest)} with ${high} degrees, coldest ${at(coldest)} with ${low}.`], turn)
  const windiest = hours.reduce((a, b) => (b.wind > a.wind ? b : a))
  const rough = windiest.wind >= 17 || warnings.some((w) => !w.km && w.level !== 'yellow' && w.from < hours[0].hour + 24)
    ? pick(['There are rough spells ahead, so stay close to home.', 'Read the warnings before you head out.'], turn)
    : windiest.wind >= 10 ? pick([`The wind peaks ${at(windiest)}.`, `It blows most ${at(windiest)}.`], turn)
      : high > 0 && low <= -1 && wet.some((h) => h.kind !== 'snow') ? pick(['It goes below freezing, so mind the ice.', 'Wet ground may freeze, so tread carefully.'], turn) : ''
  return proper([pick(DAY_OPENERS, turn), range, falls, rough].filter(Boolean).join(' '))
}

/** Days are named by the caller, which knows today from the rest. */
export function adviseWeek({ forecast, dayName, turn }) {
  // The last hours of a day are not a day to recommend.
  const [first, ...rest] = forecast.week
  const days = first.hours.reduce((sum, h) => sum + (h.span ?? 1), 0) < 6 && rest.length ? rest : forecast.week
  // Nicest: dry, calm, and neither cold nor roasting.
  const score = (d) => -Math.abs(d.high - 22) - Math.min(d.rain, 12) * 1.5 - d.wind
  const best = days.reduce((a, b) => (score(b) > score(a) ? b : a))
  const worst = days.reduce((a, b) => (score(b) < score(a) ? b : a))
  const name = (d) => dayName(d.day)
  const dry = days.filter((d) => d.rain < 0.5).length
  const mean = (list) => list.reduce((sum, d) => sum + d.high, 0) / list.length
  const turnOf = mean(days.slice(-3)) - mean(days.slice(0, 3))
  // 1970 began on a Thursday, so Saturdays are 2 and Sundays 3 days into its weeks.
  const weekend = days.filter((d) => d.day % 7 === 2 || d.day % 7 === 3)
  return [
    pick(WEEK_OPENERS, turn),
    dry >= days.length - 1 ? pick(['mostly dry.', 'nearly every day is dry.'], turn) : dry <= 2
      ? pick(['keep the rain gear handy.', 'plenty of wet days.'], turn)
      : pick([`a mixed bag with ${dry} dry days.`, `${dry} dry days out of ${days.length}.`], turn),
    best === worst || score(best) - score(worst) < 3 ? pick(['One day is much like the next.', 'There is little to choose between the days.'], turn)
      : pick([`Your best bet is ${name(best)}, and ${name(worst)} is the grumpy one.`, `The nicest day looks to be ${name(best)}; expect less of ${name(worst)}.`], turn),
    Math.abs(turnOf) >= 3 ? pick(turnOf > 0 ? ['It grows milder as the week goes on.', 'The thermometer is climbing.'] : ['It grows colder as the week goes on.', 'The thermometer is on its way down.'], turn) : '',
    weekend.length === 2 && Math.abs(turnOf) < 3 ? (weekend.every((d) => d.rain < 0.5) ? pick(['The weekend stays dry.', 'Saturday and Sunday are both dry.'], turn)
      : weekend.every((d) => d.rain >= 2) ? pick(['The weekend is a wet one, so plan something indoors.', 'Both Saturday and Sunday look wet.'], turn) : '') : '',
  ].filter(Boolean).join(' ')
}
