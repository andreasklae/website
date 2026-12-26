import { timber } from './timber.js'

self.onmessage = ({ data: { w, h } }) => {
  const made = timber(w, h)
  self.postMessage(made, [made.colour.buffer, made.normal.buffer, made.rough.buffer])
}
