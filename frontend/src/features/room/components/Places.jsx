import { MODES, useAlbumStore } from '../../photography/album3d/lib/store'
import { BROWSER, PHASES, PLACES, useRoom } from '../lib/store'
import { THINGS } from '../lib/things'

const SHELF = { en: 'Go to the shelf', no: 'Gå til hylla' }
const DESK = { en: 'Go to the desk', no: 'Gå til skrivebordet' }
const OUT = { en: 'Back to the website', no: 'Tilbake til nettsiden' }
const STEP = { en: 'Step back', no: 'Gå et steg tilbake' }

/**
 * The room for those who do not use a mouse: everything that can be clicked, as
 * buttons in order. Each is out of sight until Tab reaches it, and reaching it
 * points at the thing itself.
 */
export default function Places({ getText, shelf }) {
  const phase = useRoom((s) => s.phase)
  const place = useRoom((s) => s.place)
  const held = useRoom((s) => s.held)
  const albumOut = useAlbumStore((s) => s.mode !== MODES.SHELF)
  if (phase !== PHASES.ROOM || held || albumOut) return null
  const { go, hold, leave, back } = useRoom.getState()

  const things = Object.entries(THINGS).filter(([, t]) => t.place === place)
    .map(([id, t]) => [id, t.name, () => hold(id)])
  const choices = {
    [PLACES.ROOM]: [[PLACES.SHELF, SHELF, () => go(PLACES.SHELF)], [PLACES.DESK, DESK, () => go(PLACES.DESK)], [BROWSER, OUT, leave]],
    [PLACES.SHELF]: [
      ...shelf.map((a) => [`album-${a.id}`, a.title, () => useAlbumStore.getState().selectAlbum(a.id)]),
      ...things, [PLACES.DESK, DESK, () => go(PLACES.DESK)], ['back', STEP, back],
    ],
    [PLACES.DESK]: [
      [PLACES.SCREEN, { en: 'Go up to the computer', no: 'Gå bort til datamaskinen' }, () => go(PLACES.SCREEN)],
      ...things, [PLACES.SHELF, SHELF, () => go(PLACES.SHELF)], ['back', STEP, back],
    ],
    [PLACES.SCREEN]: [[BROWSER, OUT, leave], ['back', STEP, back]],
  }[place]

  const point = (id) => () => {
    const { point: at } = useRoom.getState()
    if (id?.startsWith('album-')) useAlbumStore.getState().setHoveredAlbum(id.slice(6))
    else at(id === 'back' ? null : id)
  }
  return (
    <nav aria-label={getText({ en: 'In the room', no: 'I rommet' })}>
      {choices.map(([id, name, act]) => (
        <button
          key={`${place}-${id}`} type="button" onClick={act} onFocus={point(id)}
          onBlur={() => { useRoom.getState().point(null); useAlbumStore.getState().setHoveredAlbum(null) }}
          className="sr-only focus:not-sr-only focus:absolute focus:left-6 focus:top-6 focus:z-10 focus:rounded-full focus:bg-[#17120d]/90 focus:px-5 focus:py-3 focus:text-sm focus:tracking-wide focus:text-[#f2e7d6] focus:outline focus:outline-2 focus:outline-[#ffc78e]"
        >
          {typeof name === 'string' ? name : getText(name)}
        </button>
      ))}
    </nav>
  )
}
