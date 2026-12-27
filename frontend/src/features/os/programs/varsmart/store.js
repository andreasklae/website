// What is remembered between visits. Storage may be blocked or full of something else.
import { MAX_AGE, MIN_AGE } from './advice.js'
import { placeById } from './places.js'

const KEY = 'klabos-varsmart-2'
export const BACKGROUNDS = ['sky', 'flowers', 'glitter', 'neutral']
const DEFAULTS = { place: 'baerum', favourites: ['baerum', 'oslo', 'berlin', 'rotterdam'], age: 20, hobbies: [], background: 'sky' }

function clean(saved) {
  const s = { ...DEFAULTS, ...saved }
  return {
    place: placeById(s.place) ? s.place : DEFAULTS.place,
    favourites: Array.isArray(s.favourites) ? [...new Set(s.favourites.filter(placeById))] : DEFAULTS.favourites,
    age: Number.isInteger(s.age) && s.age >= MIN_AGE && s.age <= MAX_AGE ? s.age : DEFAULTS.age,
    hobbies: Array.isArray(s.hobbies) ? s.hobbies.filter((h) => typeof h === 'string' && h.trim()).slice(0, 8) : [],
    background: BACKGROUNDS.includes(s.background) ? s.background : DEFAULTS.background,
  }
}

export function load() {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY)))
  } catch {
    return clean()
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Without storage the app simply forgets.
  }
}
