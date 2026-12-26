// What having something in your hand is like, for whatever it is.

import { CARDS, FOLDER } from './things.js'
import { CONTACTS, act, cardOf } from './contacts.js'
import { useRoom } from './store.js'

/** How far into your hand it has come, 0 to 1, for the light and the shade. */
export const hand = { t: 0, distance: 3 }

/** How many pages the résumé has. Known once it has been set. */
export const cv = { pages: 0 }

/** On to the next card or page. The cards go round. False if what is held has none to turn. */
export function turnHeld(by) {
  const { held, leaf, turn } = useRoom.getState()
  if (held === CARDS) { turn(by); return true }
  const count = held === FOLDER ? cv.pages : 0
  if (leaf + by < 0 || leaf + by >= count) return count > 0
  turn(by, count)
  return true
}

let telling = 0
/** Does what the uppermost card is for: opens it, or copies it and says so. */
export async function actOnCard() {
  const contact = CONTACTS[cardOf(useRoom.getState().leaf)]
  if (!(await act(contact))) return
  useRoom.setState({ copied: contact.id })
  clearTimeout(telling)
  telling = setTimeout(() => useRoom.setState({ copied: null }), 2200)
}
