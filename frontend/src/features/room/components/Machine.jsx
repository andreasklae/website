import { useCallback } from 'react'
import Desktop from '../../os/components/Desktop'
import { DESKTOP } from '../../os/lib/screen'
import computer from '../lib/computer'
import { PHASES, PLACES, pinned, useRoom } from '../lib/store'

/** A screen that has been turned off, with the computer's name bouncing about on it. */
const Asleep = ({ moving }) => (
  <div className={`kos-asleep ${moving ? '' : 'is-still'}`}>
    <div><p>Klæb<b>OS</b> <i>01</i></p></div>
  </div>
)

/**
 * The computer itself: KlæbOS, laid on the glass under the canvas. See lib/computer.js.
 * Close up it takes the mouse and the keyboard, and the canvas lets them through.
 */
export default function Machine({ pathname }) {
  const phase = useRoom((s) => s.phase)
  const place = useRoom((s) => s.place)
  const asleep = useRoom((s) => s.asleep)
  const using = phase === PHASES.ROOM && place === PLACES.SCREEN
  const el = useCallback((node) => {
    computer.el = node
    computer.css = computer.key = ''
    if (node) node.style.transform = 'scale(0)'
  }, [])
  const frame = useCallback((node) => { computer.frame = node; computer.key = '' }, [])
  const task = useCallback((node) => { computer.task = node; computer.key = '' }, [])
  const { leave, back, sleep } = useRoom.getState()

  return (
    <>
      {/* The casing and the room round it, which are behind you now. */}
      {using && <div className="fixed inset-0 z-[1]" onClick={back} />}
      <div
        ref={el} inert={!using}
        style={{
          position: 'fixed', left: 0, top: 0, width: DESKTOP.w, height: DESKTOP.h, zIndex: 1,
          transformOrigin: '0 0', visibility: pinned(phase) ? 'visible' : 'hidden',
        }}
      >
        <Desktop
          awake={using} onBrowser={leave} onPower={sleep}
          browser={{ title: window.location.host + pathname, open: phase !== PHASES.ROOM, frame, task }}
        />
        {asleep && <Asleep moving={phase === PHASES.ROOM && place !== PLACES.SHELF} />}
      </div>
    </>
  )
}
