// What can be picked up, where it is, and what it is called.
//
// Nothing here may import three: the store uses it, and the flat website loads that.

export const FOLDER = 'folder'
export const CARDS = 'cards'
export const THESIS = 'thesis'
export const BOTTLE = 'bottle'
export const MEDAL = 'medal'
export const CAMERA = 'camera'

export const THINGS = {
  [FOLDER]: { place: 'desk', name: { en: 'My résumé', no: 'CV-en min' } },
  [THESIS]: { place: 'desk', name: { en: "My master's thesis, so far", no: 'Masteroppgaven min, så langt' } },
  [CARDS]: { place: 'desk', name: { en: 'How to reach me', no: 'Slik når du meg' } },
  [BOTTLE]: {
    place: 'shelf',
    name: { en: 'KV Sortland, where I did my military service', no: 'KV Sortland, der jeg var i førstegangstjenesten' },
  },
  [MEDAL]: { place: 'shelf', name: { en: 'Norwegian championship gold, gymnastics', no: 'NM-gull i turn' } },
  [CAMERA]: { place: 'shelf', name: { en: 'Pentax KX, with a 50 mm lens', no: 'Pentax KX, med 50 mm objektiv' } },
}
