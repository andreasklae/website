import { getAssetPath } from '../../../utils/paths'

const FONTS = [
  ['Newsreader', 'newsreader', '200 800'],
  ['Instrument Sans', 'instrument-sans', '400 700'],
]

let ready = null

/** The fonts the CV is set in, the same as in its PDFs. Without them it is set in what there is. */
export function loadCvFonts() {
  ready ??= Promise.all(FONTS.map(([family, file, weight]) =>
    new FontFace(family, `url("${getAssetPath(`fonts/${file}.woff2`)}")`, { weight }).load().then((face) => document.fonts.add(face))
  )).catch((error) => { ready = null; console.warn('[cv] its fonts could not be fetched', error) })
  return ready
}
