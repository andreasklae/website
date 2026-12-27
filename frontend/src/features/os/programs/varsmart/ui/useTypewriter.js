import { useEffect, useState } from 'react'

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * A short think and then the text typed out, each time `request` goes up (and at once with `greet`).
 * Otherwise (and when the window is not the active one) the whole text is just there.
 */
export function useTypewriter(text, request, active, greet) {
  const [state, setState] = useState(() => ({ request: greet ? -1 : request, text, shown: null }))

  // A new request starts from nothing. So does a new text in the middle of it, as when the
  // warnings come in after the forecast; at any other time a new text is just there.
  let current = state
  if (state.request !== request || state.text !== text) {
    const start = (state.request !== request || state.shown !== null) && active && !still()
    current = { request, text, shown: start ? -1 : null }
    setState(current)
  } else if (!active && state.shown !== null) {
    current = { ...state, shown: null }
    setState(current)
  }

  const { shown } = current
  useEffect(() => {
    if (shown === null) return undefined
    const timer = setTimeout(() => {
      setState((s) => ({ ...s, shown: s.shown === null || s.shown + 2 >= s.text.length ? null : Math.max(0, s.shown) + 2 }))
    }, shown < 0 ? 900 : 30)
    return () => clearTimeout(timer)
  }, [shown])

  return { thinking: shown === -1, typing: shown !== null && shown >= 0, typed: shown === null ? text : text.slice(0, Math.max(0, shown)), count: shown ?? 0 }
}
