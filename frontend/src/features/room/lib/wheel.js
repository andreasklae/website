// Telling one scroll from the next.
//
// A trackpad goes on sending events for a second after the fingers have left it.
// Taken one by one, a single flick would carry you from the screen, past the
// desk and out into the room. So a run of events is one gesture until there is a
// pause, and a gesture takes at most one step.

const PAUSE_MS = 180
/** How far to scroll before it is meant. */
const ENOUGH = 50

export function wheelSteps() {
  let last = -Infinity
  let sum = 0
  let spent = false
  /**
   * Feeds one event in. `hold` says the scroll is being used for something else,
   * which takes the whole gesture. Returns -1 to step back, 1 to step in, or 0.
   */
  return (deltaY, now, hold = false) => {
    if (now - last > PAUSE_MS) { sum = 0; spent = false }
    last = now
    if (hold) spent = true
    if (spent) return 0
    sum += deltaY
    if (Math.abs(sum) < ENOUGH) return 0
    spent = true
    return sum > 0 ? -1 : 1
  }
}
