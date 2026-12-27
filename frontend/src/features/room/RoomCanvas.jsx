import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ACESFilmicToneMapping, BasicShadowMap, Color } from 'three'
import Scene from '../photography/album3d/components/Scene'
import Controls from '../photography/album3d/components/Controls'
import PhotoOverlay from '../photography/album3d/components/PhotoOverlay'
import { useAlbumData } from '../photography/album3d/lib/useAlbumData'
import { ensureFonts } from '../photography/album3d/lib/fonts'
import { MODES, useAlbumStore } from '../photography/album3d/lib/store'
import { lampLevel } from '../photography/album3d/lib/lampLevel'
import { motion } from '../photography/album3d/lib/motion'
import HeldControls from './components/HeldControls'
import Machine from './components/Machine'
import Message from './components/Message'
import Places from './components/Places'
import { resize } from './lib/stage'
import { PHASES, PLACES, useRoom } from './lib/store'

/**
 * The room, over the whole window. It lies on top of the computer's desktop and the
 * website, which show through the computer's screen: see lib/screen.js.
 */
export default function RoomCanvas({ language = 'en', getText = (t) => t.en }) {
  const { pathname } = useLocation()
  const host = useRef()
  const redraw = useRef()
  const phase = useRoom((s) => s.phase)
  const place = useRoom((s) => s.place)
  const held = useRoom((s) => s.held)
  const inRoom = phase === PHASES.ROOM
  const { shelf, album } = useAlbumData()
  const mode = useAlbumStore((s) => s.mode)
  const setNarrow = useAlbumStore((s) => s.setNarrow)

  useEffect(() => { ensureFonts() }, [])

  // A two-page spread is unreadable below roughly a tablet, so the scene
  // switches to framing one page at a time. Driven by the canvas box rather
  // than a device sniff.
  useEffect(() => {
    const check = () => setNarrow(window.innerWidth < 820 || window.innerWidth / window.innerHeight < 1.1)
    check()
    window.addEventListener('resize', check)
    window.addEventListener('orientationchange', check)
    return () => {
      window.removeEventListener('resize', check)
      window.removeEventListener('orientationchange', check)
    }
  }, [setNarrow])

  // Reset the scene when leaving the page so no textures outlive the route.
  useEffect(() => () => useAlbumStore.getState().close(), [])

  useEffect(() => {
    const onResize = () => { resize(); redraw.current?.() }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // An album left out is put back before anything else can be.
  useEffect(() => { if (place !== PLACES.SHELF) useAlbumStore.getState().close() }, [place])

  // Hand the WebGL context back when the room is let go. A browser allows only
  // a handful at a time, and one left alive per visit eventually exhausts them
  // — after which nothing on the page can get a context at all and the whole
  // scene silently falls back to the flat page.
  const renderer = useRef(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => () => {
    renderer.current?.forceContextLoss?.()
    renderer.current?.dispose?.()
    renderer.current = null
  }, [])

  return (
    <>
    <Machine pathname={pathname} />
    <div
      ref={host}
      className="fixed inset-0 z-[3000] touch-none"
      // Shown by the camera, in the frame where it first matches the page.
      style={{ opacity: 0, pointerEvents: inRoom && place !== PLACES.SCREEN ? 'auto' : 'none', visibility: phase === PHASES.FLAT ? 'hidden' : 'visible' }}
    >
      <Canvas
        // Drawn when something moves, and not otherwise: see lib/motion.js.
        frameloop="demand"
        // Not its own say: up at the computer, the mouse is the computer's.
        style={{ pointerEvents: 'inherit' }}
        dpr={[1, 1.5]}
        shadows={{ type: BasicShadowMap, autoUpdate: false }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true, stencil: false }}
        camera={{ fov: 30, position: [0, 0.10, 3.35], near: 0.1, far: 70 }}
        key={attempt}
        // A click on nothing in particular is a step back.
        onPointerMissed={() => {
          const album = useAlbumStore.getState()
          if (album.mode === MODES.COVER) album.close()
          else if (album.mode === MODES.SHELF && useRoom.getState().phase === PHASES.ROOM) useRoom.getState().back()
        }}
        onCreated={({ gl, scene, camera, invalidate }) => {
          renderer.current = gl
          redraw.current = invalidate

          // A lost context is the one failure here that looks like nothing at
          // all: three carries on, draws nothing, and reports no error, so the
          // page is simply dark. It happens when a browser runs out of
          // contexts — it drops the oldest — or when the driver resets. Say so,
          // and build the scene again.
          const canvas = gl.domElement
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            console.warn('[album3d] the WebGL context was lost; rebuilding the scene')
            setAttempt((n) => (n < 3 ? n + 1 : n))
          })

          if (import.meta.env?.DEV) {
            // Somewhere to look from the console when the scene is not
            // showing what it should.
            window.__album = { gl, scene, camera, lampLevel, motion, store: useAlbumStore, room: useRoom }
          }
          gl.toneMapping = ACESFilmicToneMapping
          gl.toneMappingExposure = 1.15
          // An unlit room, not the page showing through the canvas.
          scene.background = new Color('#0b0a09')
        }}
      >
        <Scene shelf={shelf} album={album} language={language} host={host} />
      </Canvas>

      {/* The edges of the room fall away. Laid over the canvas rather than
          drawn in it, and gone when there are photographs to look at. */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${inRoom && mode === MODES.SHELF && place !== PLACES.SCREEN && !held ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'radial-gradient(120% 95% at 56% 54%, transparent 48%, rgba(6,4,3,0.62) 100%)' }}
      />

      <Places getText={getText} shelf={shelf} />
      {inRoom && <Controls getText={getText} />}
      {inRoom && <HeldControls getText={getText} language={language} />}
      <PhotoOverlay getText={getText} />
      <Message getText={getText} />

      {mode !== MODES.SHELF && !album && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="text-sm italic tracking-wide text-black/40">
            {getText({ en: 'Fetching the album…', no: 'Henter albumet…' })}
          </p>
        </div>
      )}
    </div>
    </>
  )
}
