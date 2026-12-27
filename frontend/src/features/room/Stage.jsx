import { useLayoutEffect, useRef } from 'react'
import stage, { pin, unpin } from './lib/stage'
import { pinned, useRoom } from './lib/store'

/**
 * Holds the website. `bar` is what floats over the page; `children` is what
 * scrolls under it. See lib/stage.js for what happens to it in the room.
 */
export default function Stage({ className, bar, children }) {
  const el = useRef()
  const flow = useRef()
  const spacer = useRef()
  const held = useRoom((s) => pinned(s.phase))

  useLayoutEffect(() => {
    Object.assign(stage, { el: el.current, flow: flow.current, spacer: spacer.current })
  }, [])

  useLayoutEffect(() => {
    if (!held) return undefined
    pin()
    return unpin
  }, [held])

  return (
    <>
      <div ref={el} className={className}>
        {bar}
        <div ref={flow} className="flex min-h-screen flex-col">{children}</div>
      </div>
      <div ref={spacer} aria-hidden />
    </>
  )
}
