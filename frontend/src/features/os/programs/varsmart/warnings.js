// Warnings are read off the same forecasts as everything else, as far as two days ahead.
import { PLACES, distanceKm } from './places.js'
import { forecast } from './weather.js'

export const LEVELS = ['yellow', 'orange', 'red']
export const NEARBY_KM = 120

const most = (hours, of) => Math.max(...hours.map(of))
const least = (hours, of) => Math.min(...hours.map(of))

/** Which hours to blame, and how bad it gets: [first, last] of those over the line. */
const span = (hours, test) => {
  const hit = hours.filter(test)
  return hit.length ? [hit[0].hour, hit[hit.length - 1].hour + 1] : null
}

export function warningsFor(place, ms) {
  const { week } = forecast(place, ms)
  const nowHour = Math.floor(ms / 3_600_000)
  const hours = week.slice(0, 3).flatMap((d) => d.hours).filter((h) => h.hour >= nowHour && h.hour < nowHour + 48)
  const found = []
  const add = (type, level, range, title, text, advice) => {
    if (range) found.push({ id: `${place.id}-${type}`, type, level, place, from: range[0], to: range[1], title, text, advice })
  }

  const wind = most(hours, (h) => h.wind)
  if (wind >= 13.5) {
    const level = wind >= 23 ? 'red' : wind >= 18 ? 'orange' : 'yellow'
    add('wind', level, span(hours, (h) => h.wind >= 13.5), 'Strong wind', `Wind up to ${wind} m/s. Loose objects may be blown about, and ferries and bridges may be affected.`, 'Secure loose items. Stay off exposed mountain roads and the sea.')
  }
  const wet = hours.slice(0, 24).reduce((sum, h) => sum + (h.kind === 'snow' ? 0 : h.rain), 0)
  if (wet >= 20) add('rain', wet >= 45 ? 'orange' : 'yellow', span(hours.slice(0, 24), (h) => h.rain), 'Heavy rain', `About ${Math.round(wet)} mm of rain within a day. Small streams can rise quickly.`, 'Keep away from swollen rivers and check drains.')
  const snow = hours.slice(0, 24).reduce((sum, h) => sum + (h.kind === 'snow' ? h.rain : 0), 0)
  if (snow >= 6) add('snow', snow >= 18 ? 'orange' : 'yellow', span(hours.slice(0, 24), (h) => h.kind === 'snow' && h.rain), 'Heavy snowfall', `About ${Math.round(snow)} cm of new snow. Poor visibility and slow traffic.`, 'Allow extra time and drive only with winter tyres.')
  // Wet ground that freezes, or rain that lands on frozen ground.
  const icy = (h, i) => h.temp <= 0.5 && h.temp > -6 && hours.slice(Math.max(0, i - 8), i + 1).some((p) => p.rain && p.temp > -0.5 && p.temp < 2.5)
  add('ice', 'yellow', span(hours.slice(0, 24), icy), 'Icy roads and pavements', 'Water on the ground is freezing. It can be extremely slippery.', 'Walk carefully, use spikes and slow down.')
  const cold = least(hours, (h) => h.temp)
  if (cold <= -22) add('cold', cold <= -35 ? 'orange' : 'yellow', span(hours, (h) => h.temp <= -22), 'Extreme cold', `Down to ${cold} °C. Frostbite comes quickly on bare skin.`, 'Cover up, limit time outside and look after older neighbours.')
  const dry = week.slice(0, 3).every((d) => d.rain < 0.5)
  if (dry && most(hours, (h) => h.temp) >= 19) add('fire', 'yellow', span(hours, (h) => h.temp >= 15), 'Forest fire danger', 'Dry vegetation catches fire easily and large areas can be affected.', 'Do not light fires outdoors.')

  return found.sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level))
}

/** The whole country, worst first. */
export const allWarnings = (ms) => PLACES.filter((p) => !p.abroad).flatMap((p) => warningsFor(p, ms)).sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level))

export const warningsNear = (place, all) => all
  .map((w) => ({ ...w, km: distanceKm(place, w.place) }))
  .filter((w) => w.km <= NEARBY_KM)
  .sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) || a.km - b.km)
