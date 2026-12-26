import { parquet } from './parquet.js'
import { timber } from './timber.js'

self.onmessage = ({ data: { kind, w, h } }) => {
  const made = kind === 'parquet' ? parquet(w) : timber(w, h)
  self.postMessage(made, [made.colour.buffer, made.normal.buffer, made.rough.buffer])
}
