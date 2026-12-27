import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Desktop from './components/Desktop'
import { programOf } from './lib/programs'
import { DESKTOP } from './lib/screen'
import { useWindows } from './lib/windows'

/**
 * The computer on a page of its own, for working on it. Only there in development.
 * /os?open=drive starts with that program open.
 */
export default function OsPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const page = useRef(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const fit = () => setScale(Math.min(page.current.clientWidth / DESKTOP.w, page.current.clientHeight / DESKTOP.h))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const first = params.get('open')
  useEffect(() => {
    const p = programOf(first)
    if (p?.size) useWindows.getState().open(p.id, p.size)
  }, [first])

  return (
    <div ref={page} style={{ position: 'fixed', inset: 0, background: '#0b0a09', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%, -50%) scale(${scale})`, width: DESKTOP.w, height: DESKTOP.h }}>
        <Desktop onBrowser={() => navigate('/')} />
      </div>
    </div>
  )
}
