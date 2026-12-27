// What is remembered between visits. Storage may be blocked or full of something else.
import { isPlace, placeById } from './places.js'

const KEY = 'klabos-varsmart-3'
export const BACKGROUNDS = ['sky', 'flowers', 'glitter', 'neutral']
const FIRST = ['baerum', 'oslo', 'berlin', 'rotterdam'].map(placeById)

/** `welcomed` is whether the question about the position has been answered, one way or the other. */
function clean(saved) {
  const s = saved ?? {}
  const favourites = Array.isArray(s.favourites) ? s.favourites.filter(isPlace) : FIRST
  return {
    welcomed: s.welcomed === true,
    place: isPlace(s.place) ? s.place : FIRST[0],
    favourites: favourites.filter((p, i) => favourites.findIndex((o) => o.id === p.id) === i).slice(0, 20),
    background: BACKGROUNDS.includes(s.background) ? s.background : 'sky',
  }
}

/** Read and write one thing in the browser's storage, which may refuse both. */
export function recall(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}
export function keep(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Without storage the app simply forgets. */ }
}

export const load = () => clean(recall(KEY))
export const save = (state) => keep(KEY, state)
