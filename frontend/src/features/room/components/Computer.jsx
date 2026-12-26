import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  CanvasTexture, LinearMipmapLinearFilter, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace,
} from 'three'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { useMotion } from '../../photography/album3d/lib/motion'
import { DESK } from '../lib/desk'
import { desktopTexture, paintDesktop } from '../lib/desktop'
import { glassMaterial } from '../lib/glassMaterial'
import { SHEET, paintPrints } from '../lib/keys'
import { cable, keyboard, monitor, stand } from '../lib/machine'
import { SCREEN, screenMatrix, windowRect } from '../lib/screen'
import { pageAspect } from '../lib/stage'
import { travel } from '../lib/travel'
import { GLASS, cursor, onBrowser } from '../lib/pointing'
import { BROWSER, PLACES, useRoom } from '../lib/store'

/** What the screen throws on the desk, in candela. A dark page throws less. */
const GLOW = { light: 3.6, dark: 1.3 }

function printsTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = SHEET.cols * SHEET.cell
  canvas.height = SHEET.rows * SHEET.cell
  paintPrints(canvas.getContext('2d'))
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.minFilter = LinearMipmapLinearFilter
  t.anisotropy = 8
  return t
}

/** From the back of the keyboard, round behind the monitor's foot. */
const keyboardLead = ([kx, y, kz], [sx, , sz]) => cable([
  [kx + 0.5, y + 0.12, kz - 0.5], [kx + 0.56, y + 0.05, kz - 0.66], [kx + 0.9, y + 0.024, kz - 0.8],
  [sx + 1.18, y + 0.024, sz - 0.2], [sx + 1.1, y + 0.024, sz - 1.3], [sx + 0.7, y + 0.024, sz - 2.1],
], '#a89d84')

export default function Computer({ layout, pathname }) {
  const invalidate = useThree((s) => s.invalidate)
  const light = useRef()

  const matrix = useMemo(() => screenMatrix(layout.screen), [layout])
  // Where the window is on the glass, for the page's shape as it last was.
  const win = useRef({ aspect: 0, rect: null }).current
  const parts = useMemo(() => ({
    machine: monitor(), foot: stand(), keys: keyboard(),
    lead: keyboardLead(layout.keyboard.position, layout.screen.position), glass: new PlaneGeometry(SCREEN.w, SCREEN.h),
  }), [layout])
  const map = useMemo(desktopTexture, [])
  const glass = useMemo(() => glassMaterial(map), [map])
  const [plastic, printed] = useMemo(() => {
    const m = () => inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }))
    const keys = m()
    keys.map = printsTexture()
    return [m(), keys]
  }, [])
  const aim = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, -0.75, 2)
    return o
  }, [])

  useEffect(() => () => {
    map.dispose(); glass.dispose(); plastic.dispose(); printed.map.dispose(); printed.dispose()
  }, [map, glass, plastic, printed])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])

  const frameWindow = () => {
    // The page's shape, not the canvas's: a scrollbar comes off the page alone.
    win.aspect = pageAspect()
    const rect = win.rect = windowRect(win.aspect)
    glass.uniforms.uWindow.value.set(
      rect.x - rect.w / 2, rect.y - rect.h / 2, rect.x + rect.w / 2, rect.y + rect.h / 2)
    paintDesktop(map, rect, window.location.host + pathname)
  }

  useLayoutEffect(() => {
    const paint = () => { frameWindow(); invalidate() }
    paint()
    // Again in its own typeface, if that was still on its way.
    let live = true
    document.fonts?.load('bold 24px "JetBrains Mono"').then(() => { if (live) paint() }).catch(() => {})
    return () => { live = false }
  }, [glass, map, pathname, invalidate])

  // The tube comes on as you pull away from it, and is gone again by the time
  // the page is the size of the window.
  useMotion(() => {
    // In the same frame as the page itself is laid there.
    if (win.aspect !== pageAspect()) frameWindow()
    const tube = Math.min(1, travel.s * 3.2)
    if (light.current) {
      light.current.intensity = tube * (document.body.classList.contains('dark-theme') ? GLOW.dark : GLOW.light)
    }
    glass.uniforms.uTube.value = tube
    return false
  })

  // At the desk, the screen or the keyboard brings you up to it; there, the
  // browser takes you back into it.
  const pointed = (e) => {
    const { place: now, point } = useRoom.getState()
    if (now === PLACES.SHELF) return
    e.stopPropagation()
    const browser = now === PLACES.SCREEN && onBrowser(e)
    cursor(now === PLACES.DESK || browser)
    point(now === PLACES.DESK ? PLACES.SCREEN : browser ? BROWSER : null)
  }
  const handlers = {
    onPointerMove: pointed,
    onPointerOut: () => { cursor(false); useRoom.getState().point(null) },
    onClick: (e) => {
      const { place: now, go, leave } = useRoom.getState()
      e.stopPropagation()
      if (now === PLACES.DESK) go(PLACES.SCREEN)
      else if (now === PLACES.SCREEN && onBrowser(e)) { cursor(false); leave() }
    },
  }

  return (
    <group {...handlers}>
      <group matrixAutoUpdate={false} matrix={matrix}>
        <mesh geometry={parts.machine} material={plastic} castShadow receiveShadow />
        <mesh name={GLASS} geometry={parts.glass} material={glass} />
        {/* Nothing it lights is behind it, so it needs no shadow to say so. */}
        <spotLight ref={light} target={aim} color="#dfe6f2" position={[0, 0, 0.1]}
          angle={1.35} penumbra={1} decay={2} intensity={0} />
        <primitive object={aim} />
      </group>
      <mesh geometry={parts.foot} material={plastic} castShadow receiveShadow
        position={[layout.screen.position[0], DESK.top, layout.screen.position[2]]}
        rotation-y={layout.screen.yaw} />
      <mesh geometry={parts.keys} material={printed} castShadow receiveShadow
        position={layout.keyboard.position} rotation-y={layout.keyboard.yaw} />
      <mesh geometry={parts.lead} material={plastic} receiveShadow />
    </group>
  )
}
