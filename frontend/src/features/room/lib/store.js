import { create } from 'zustand'

/**
 * Whether the visitor is on the flat website or in the room, and where in it.
 *
 *   flat      the website, as it always was
 *   waiting   the room is being fetched and built; the website is still live
 *   entering  the page is pulling back onto the computer's screen
 *   room      in the room, at `place`
 *   leaving   lamps out, then into the screen, which becomes the page again
 *
 * Nothing here may import three: the flat website loads this file.
 */
export const PHASES = {
  FLAT: 'flat', WAITING: 'waiting', ENTERING: 'entering', ROOM: 'room', LEAVING: 'leaving',
}

/** Where you can stand. */
export const PLACES = { ROOM: 'room', SHELF: 'shelf', DESK: 'desk', SCREEN: 'screen' }

/** One step back from each. From the room there is only the way out to show. */
const BEHIND = { shelf: PLACES.ROOM, desk: PLACES.ROOM, screen: PLACES.DESK }

/** What can be pointed at, besides a place: the browser, which is the way out. */
export const BROWSER = 'browser'

const KEY = 'ak-room'

/** The last choice, flat or room. Storage can be switched off, and then it is flat. */
export const choseRoom = () => {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}
const remember = (room) => {
  try { localStorage.setItem(KEY, room ? '1' : '0') } catch { /* not remembered */ }
}

export const useRoom = create((set, get) => ({
  phase: PHASES.FLAT,
  place: PLACES.ROOM,
  /** Counts up each time the way out should be pointed out again. */
  hint: 0,
  /** What the pointer is on: a place you could go to, BROWSER, or null. */
  over: null,

  enter: () => { if (get().phase === PHASES.FLAT) set({ phase: PHASES.WAITING, place: PLACES.ROOM }) },
  /** The scene is built and has been drawn once. */
  ready: () => { if (get().phase === PHASES.WAITING) set({ phase: PHASES.ENTERING }) },
  arrived: () => {
    if (get().phase !== PHASES.ENTERING) return
    remember(true)
    set((s) => ({ phase: PHASES.ROOM, hint: s.hint + 1 }))
  },
  leave: () => {
    if (get().phase !== PHASES.ROOM) return
    remember(false)
    set({ phase: PHASES.LEAVING, over: null })
  },
  left: () => { if (get().phase === PHASES.LEAVING) set({ phase: PHASES.FLAT, place: PLACES.ROOM }) },
  /** The room could not be built. */
  fail: () => { remember(false); set({ phase: PHASES.FLAT, place: PLACES.ROOM }) },

  go: (place) => {
    if (get().phase !== PHASES.ROOM || get().place === place) return
    // Close up on the screen is where the way out is taken, so it is said again.
    set((s) => ({ place, over: null, hint: s.hint + (place === PLACES.SCREEN ? 1 : 0) }))
  },
  /** Called on every move of the pointer, so it only speaks up when it changes. */
  point: (over) => { if (get().over !== over) set({ over }) },
  /** One step back; from the middle of the room there is only the way out to show. */
  back: () => set((s) => (s.phase !== PHASES.ROOM ? s
    : s.place === PLACES.ROOM ? { hint: s.hint + 1 } : { place: BEHIND[s.place], over: null })),
}))

/** The page is on the computer's screen rather than on the visitor's own. */
export const pinned = (phase) =>
  phase === PHASES.ENTERING || phase === PHASES.ROOM || phase === PHASES.LEAVING
