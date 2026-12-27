import { useEffect, useSyncExternalStore } from 'react'
import { askForecast, askWarnings, liveForecast, liveWarnings, subscribe, versionNow } from './live'
import { allWarnings } from './warnings'
import { forecast as demoForecast } from './weather'

/** The best forecast there is for a place: the real one, or an invented one when that cannot be had. */
export function weatherFor(place, now) {
  const live = liveForecast(place, now)
  return live.source === 'missing' ? { forecast: demoForecast(place, now), source: 'demo' } : live
}

/** Asks for what is shown, as long as the window is the one in use, and draws again when it comes. */
export function useLive(places, now, active) {
  useSyncExternalStore(subscribe, versionNow)
  const wanted = places.map((p) => `${p.lat},${p.lon}`).join(' ')
  useEffect(() => {
    if (!active) return
    places.forEach(askForecast)
    askWarnings()
    // `wanted` stands for the places, which are new objects each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, now, active])
}

/** Invented warnings only ever go with invented weather. */
export function warningsFor(now, demo) {
  const live = liveWarnings(now)
  return live.source === 'missing' && demo ? { warnings: allWarnings(now), source: 'demo' } : live
}
