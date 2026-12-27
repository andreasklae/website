// Mr. Praktisk's side of the conversation. The original sent the weather, age, hobbies and
// warnings to a language model; here the same things pick from written lines instead.
import { COMING_LINES, DANGER, DANGER_INDOOR, DAY_OPENERS, EXTRAS, GREETINGS, HOBBIES, SAFETY, TIPS, WARNING_LINES, WEATHER, WEEK_HOBBY, WEEK_NO_HOBBY, WEEK_OPENERS } from './lines.js'
import { norwayDay } from './weather.js'

export const MIN_AGE = 13
export const MAX_AGE = 25

export const ageGroup = (age) => (age <= 15 ? 'young' : age <= 19 ? 'teen' : age <= 24 ? 'student' : 'adult')

/** The line for this turn. Turns that follow each other never get the same one. */
const pick = (pool, turn) => pool[((turn % pool.length) + pool.length) % pool.length]

const fill = (line, words) => line.replace(/\{(\w+)\}/g, (_, key) => words[key])
const capital = (text) => text[0].toUpperCase() + text.slice(1)

export function conditionOf(hour, warnings = []) {
  if (hour.wind >= 17 || warnings.some((w) => w.type === 'wind' && w.level !== 'yellow')) return 'storm'
  if (hour.thunder) return 'thunder'
  if (warnings.some((w) => w.type === 'ice')) return 'ice'
  if (hour.rain > 2.5 && hour.kind === 'rain') return 'heavyrain'
  if (hour.rain) return hour.kind === 'snow' ? 'snow' : 'rain'
  const t = hour.temp
  return t <= -8 ? 'freezing' : t < 3 ? 'cold' : t < 11 ? 'cool' : t < 18 ? 'mild' : t < 24 ? 'warm' : 'hot'
}

const DANGEROUS = ['storm', 'thunder']

const kindOf = (hobby) => HOBBIES.find((h) => h.match.test(hobby))
const hobbyWords = (hobby) => ({ hobby: hobby.toLowerCase(), Hobby: capital(hobby.toLowerCase()) })

/** Whether the weather suits a hobby, for an hour or a whole day. */
function suits(kind, { temp, rain, wind }, sun) {
  if (kind.snow) return temp <= 1 && wind < 10 && sun !== 'midnight'
  if (kind.indoor) return !rain && wind < 10 && temp >= 8
  return !rain && wind < 10 && temp >= (kind.water ? 6 : kind.grip ? 4 : -8)
}

function hobbyLine(hobby, hour, condition, sun, turn, brewing) {
  const kind = kindOf(hobby)
  const danger = DANGEROUS.includes(condition) || (brewing && !kind.indoor) || (condition === 'ice' && (kind.grip || kind.snow))
    || (kind.water && (hour.wind >= 11 || condition === 'heavyrain' || condition === 'ice'))
  const fine = condition !== 'ice' && suits(kind, hour, sun.kind)
  const pool = danger ? (kind.indoor ? DANGER_INDOOR : DANGER) : fine ? kind.good : kind.poor
  return fill(pick(pool, turn), hobbyWords(hobby))
}

/** The big bubble: the weather now, any warning, and something about you. */
export function adviseNow({ place, forecast, warnings, age, hobbies, turn }) {
  const hour = forecast.now
  const group = ageGroup(age)
  // Only what is going on now decides what the weather "is"; the rest is a heads-up.
  const condition = conditionOf(hour, warnings.filter((w) => w.from <= hour.hour))
  const brewing = warnings.some((w) => w.level !== 'yellow' && w.from <= hour.hour + 6)
  const words = { place: place.name, temp: Math.round(hour.temp) + 0 }
  const parts = [pick(GREETINGS[group], turn), fill(pick(WEATHER[condition], turn), words)]

  const warning = warnings[0]
  if (warning) {
    const days = norwayDay(warning.from * 3_600_000) - norwayDay(hour.hour * 3_600_000)
    const lines = warning.from <= hour.hour ? WARNING_LINES : COMING_LINES
    parts.push(fill(pick(lines, turn), { level: warning.level, title: warning.title.toLowerCase(), when: days ? (days === 1 ? 'tomorrow' : 'in a couple of days') : 'later today' }))
  }
  else {
    const extra = hour.wind >= 9 && !DANGEROUS.includes(condition) ? 'windy'
      : hour.fog ? 'fog' : forecast.sun.kind === 'polar' ? 'dark' : forecast.sun.kind === 'midnight' ? 'midnight' : null
    if (extra) parts.push(pick(EXTRAS[extra], turn))
  }
  const tips = DANGEROUS.includes(condition) || condition === 'ice' ? SAFETY : TIPS[group]
  parts.push(hobbies.length ? hobbyLine(pick(hobbies, turn), hour, condition, forecast.sun, turn, brewing) : pick(tips, turn))
  return parts.join(' ')
}

const clockText = (hour) => `${String(hour.clock).padStart(2, '0')}:00`

/** How the next 24 hours develop. */
export function adviseDay({ forecast, warnings, age, turn }) {
  const hours = forecast.next24
  const temps = hours.map((h) => h.temp)
  const high = Math.max(...temps)
  const low = Math.min(...temps)
  const warmest = hours[temps.indexOf(high)]
  const coldest = hours[temps.indexOf(low)]
  const wet = hours.filter((h) => h.rain)
  const what = wet.some((h) => h.kind === 'rain') ? 'rain' : wet[0]?.kind
  const falls = !wet.length ? pick(['It stays dry all the way.', 'Not a drop in sight.'], turn)
    : hours[0].rain ? pick([`Some ${what} now, on and off for about ${wet.length} hours in all.`, `The ${what} is already here, ${wet.length} wet hours ahead.`], turn)
      : pick([`Expect ${what} from around ${clockText(wet[0])}.`, `The ${what} rolls in about ${clockText(wet[0])}.`], turn)
  const range = high - low < 2
    ? pick([`Steady, around ${Math.round(high) + 0} degrees.`, `Hardly any change, about ${Math.round(high) + 0} degrees.`], turn)
    : pick([`From ${Math.round(low) + 0} degrees at ${clockText(coldest)} to ${Math.round(high) + 0} at ${clockText(warmest)}.`,
        `Warmest at ${clockText(warmest)} with ${Math.round(high) + 0}, coolest ${Math.round(low) + 0} at ${clockText(coldest)}.`], turn)
  const windiest = Math.max(...hours.map((h) => h.wind))
  const risk = windiest >= 17 || warnings.some((w) => w.level !== 'yellow')
    ? pick(['Rough spells ahead, so plan to stay close to home.', 'Keep an eye on the warnings before heading out.'], turn)
    : ''
  return [pick(DAY_OPENERS[ageGroup(age)], turn), range, falls, risk].filter(Boolean).join(' ')
}

/** Days are named by the caller, which knows today from the rest. */
export function adviseWeek({ forecast, dayName, age, hobbies, turn }) {
  const days = forecast.week
  // Nicest: dry, calm and, for Norway, the warmer the better.
  const score = (d) => d.high - d.rain * 2 - d.wind
  const best = days.reduce((a, b) => (score(b) > score(a) ? b : a))
  const worst = days.reduce((a, b) => (score(b) < score(a) ? b : a))
  const dry = days.filter((d) => d.rain < 0.5).length
  const when = dayName(days.indexOf(best))
  const rough = best.wind >= 14
  const parts = [
    pick(WEEK_OPENERS[ageGroup(age)], turn),
    dry >= 5 ? pick(['Mostly dry.', 'Precious little rain.'], turn) : dry <= 2
      ? pick(['Keep the rain gear handy.', 'Plenty of wet days.'], turn)
      : pick([`A mixed bag with ${dry} dry days.`, `${dry} dry days out of seven.`], turn),
    pick([`${when} looks nicest`, `Your best bet is ${when}`], turn) + pick([`, and ${dayName(days.indexOf(worst))} is the grumpy one.`, `; go easy on ${dayName(days.indexOf(worst))}.`], turn),
  ]
  if (rough) parts.push(pick(['Even then it blows hard, so check the warnings.', 'It’s a windy week, so stay sheltered.'], turn))
  else if (hobbies.length) {
    const hobby = pick(hobbies, turn)
    const kind = kindOf(hobby)
    const words = { ...hobbyWords(hobby), day: kind.indoor ? dayName(days.indexOf(worst)) : when }
    const fine = kind.indoor || suits(kind, { temp: best.high, rain: best.rain >= 2, wind: best.wind }, forecast.sun.kind)
    parts.push(fill(pick(fine ? WEEK_HOBBY : WEEK_NO_HOBBY, turn), words))
  } else parts.push(pick(TIPS[ageGroup(age)], turn + 1))
  return parts.join(' ')
}
