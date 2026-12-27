import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DoubleSide, MeshStandardMaterial } from 'three'
import { getAssetPath } from '../../../utils/paths'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { prefersReducedMotion, useMotion } from '../../photography/album3d/lib/motion'
import { loadCvFonts } from '../lib/cvFonts'
import { PAPER, cvPages, fontOf, paintPage } from '../lib/cvPages'
import { cv, turnHeld } from '../lib/held'
import { SHEET, TURNED, bendSheet, canvasTexture, sheetGeometry } from '../lib/paper'
import { useRoom } from '../lib/store'
import { FOLDER } from '../lib/things'
import Holdable, { flatOn } from './Holdable'

/** The folder is a little larger than the paper in it. */
const COVER = { w: 1.2, h: 1.68 }
/** Pixels to a point: enough for the page to fill a sharp screen. */
const SCALE = 2.4
const TILT = [0.16, 0.12]
/** Seconds to turn a page over. */
const TURN = 0.7

/** Printed on one side. On the other the ink only just shows through. */
const ONE_SIDED = {
  key: 'one-sided',
  apply: (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if ( ! gl_FrontFacing ) diffuseColor.rgb = mix( vec3( 0.93, 0.91, 0.86 ), diffuseColor.rgb, 0.05 );`)
  },
}

const board = '#c9a468'

function paintCover(label) {
  return (ctx, w, h) => {
    ctx.fillStyle = board
    ctx.fillRect(0, 0, w, h)
    // Card is made of fibres, and has been carried about.
    for (let i = 0; i < 2600; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453
      const b = Math.sin(i * 78.233) * 24634.6345
      ctx.fillStyle = i % 2 ? 'rgba(255,240,205,0.13)' : 'rgba(92,60,24,0.11)'
      ctx.fillRect((a - Math.floor(a)) * w, (b - Math.floor(b)) * h, 2 + (i % 9), 1)
    }
    const edge = ctx.createLinearGradient(w * 0.86, 0, w, 0)
    edge.addColorStop(0, 'rgba(88,54,20,0)')
    edge.addColorStop(1, 'rgba(88,54,20,0.3)')
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, w, h)
    // A label, typed.
    ctx.fillStyle = '#f3ecdb'
    ctx.fillRect(w * 0.2, h * 0.2, w * 0.6, h * 0.15)
    ctx.strokeStyle = '#a8432f'
    ctx.lineWidth = 3
    ctx.strokeRect(w * 0.2 + 7, h * 0.2 + 7, w * 0.6 - 14, h * 0.15 - 14)
    ctx.fillStyle = '#2a2520'
    ctx.textAlign = 'center'
    ctx.font = `700 ${w * 0.074}px "Courier New", Courier, monospace`
    ctx.fillText(label, w / 2, h * 0.269)
    ctx.font = `${w * 0.043}px "Courier New", Courier, monospace`
    ctx.fillText('Andreas Klæboe', w / 2, h * 0.315)
  }
}

/** The pages of the CV, painted while the folder is in hand and let go after. */
function usePages(language, open) {
  const invalidate = useThree((s) => s.invalidate)
  const [pages, setPages] = useState([])
  useEffect(() => {
    if (!open) return undefined
    let live = true
    const made = []
    const file = getAssetPath(`docs/CV_Andreas_Klaeboe_${language === 'no' ? 'NO' : 'EN'}.md`)
    const text = fetch(file).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
    Promise.all([text, loadCvFonts()]).then(([markdown]) => {
      if (!live) return
      const ruler = document.createElement('canvas').getContext('2d')
      const measure = (text, style) => { ruler.font = fontOf(style); return ruler.measureText(text).width }
      for (const items of cvPages(markdown, measure)) {
        made.push(canvasTexture(PAPER.w * SCALE, PAPER.h * SCALE, (ctx) => paintPage(ctx, items, SCALE)))
      }
      cv.pages = made.length
      setPages(made)
      invalidate()
    }).catch((error) => console.warn('[room] the résumé could not be fetched', error))
    return () => { live = false; made.forEach((t) => t.dispose()) }
  }, [language, open, invalidate])
  return pages
}

/** One sheet, and the turning of it. */
function Sheet({ map, over, z, laid }) {
  const mesh = useRef()
  const geometry = useMemo(() => sheetGeometry(), [])
  const material = useMemo(() => inRoom(new MeshStandardMaterial({ roughness: 0.86, side: DoubleSide }), ONE_SIDED), [])
  const s = useRef({ t: 0 }).current
  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])
  useEffect(() => { material.map = map ?? null; material.needsUpdate = true }, [material, map])
  useMotion((delta) => {
    const goal = Number(over)
    if (s.t === goal) return false
    s.t = prefersReducedMotion() ? goal : s.t + Math.sign(goal - s.t) * Math.min(Math.abs(goal - s.t), delta / TURN)
    const t = s.t * s.t * (3 - 2 * s.t)
    bendSheet(geometry, t)
    mesh.current.position.z = z + (laid - z) * t
    return true
  })
  return <mesh ref={mesh} geometry={geometry} material={material} position-z={z} receiveShadow frustumCulled={false} />
}

/** The résumé, in a card folder. Taking it up opens it. */
export default function Folder({ place, language }) {
  const held = useRoom((s) => s.held === FOLDER)
  const leaf = useRoom((s) => (s.held === FOLDER ? s.leaf : 0))
  const amount = useRef(0)
  const [open, setOpen] = useState(false)
  const pages = usePages(language, open)
  const front = useRef()

  const cover = useMemo(() => canvasTexture(720, 1008, paintCover(language === 'no' ? 'CV' : 'RÉSUMÉ')), [language])
  const materials = useMemo(() => ({
    front: inRoom(new MeshStandardMaterial({ roughness: 0.9 })),
    card: inRoom(new MeshStandardMaterial({ color: board, roughness: 0.92 })),
    paper: inRoom(new MeshStandardMaterial({ color: '#f1ece0', roughness: 0.88 })),
  }), [])
  materials.front.map = cover
  useEffect(() => () => cover.dispose(), [cover])
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])

  useMotion(() => {
    // Nothing is painted until it is first taken up, nor kept once it is down.
    const wants = held || amount.current > 0
    if (wants !== open) setOpen(wants)
    const t = Math.min(1, Math.max(0, (amount.current - 0.35) / 0.65))
    front.current.rotation.y = -t * TURNED
    return false
  })

  const rest = useMemo(() => {
    const [x, y, z] = place.position
    return flatOn([x, y + 0.012, z], place.yaw)
  }, [place])

  const left = -COVER.w / 2
  const sheets = Math.max(pages.length, 1)
  return (
    <Holdable id={FOLDER} rest={rest} reach={[SHEET.w * 1.5, COVER.h]} pad={1.17} middle={-0.085} turn={TILT} amount={amount}
      onUse={() => turnHeld(1)}>
      <mesh material={materials.card} castShadow receiveShadow>
        <boxGeometry args={[COVER.w, COVER.h, 0.012]} />
      </mesh>
      {/* The fold, which the front turns on. */}
      <mesh material={materials.card} position={[left - 0.004, 0, 0.012]}>
        <boxGeometry args={[0.02, COVER.h - 0.002, 0.034]} />
      </mesh>
      {/* The tab, standing out past the edge. */}
      <mesh material={materials.card} position={[COVER.w / 2 + 0.03, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.42, 0.011]} />
      </mesh>
      <group position={[-SHEET.w / 2 - 0.01, 0, 0.01]}>
        {Array.from({ length: sheets }, (_, i) => (
          <Sheet key={i} map={pages[i]} over={i < leaf && held} z={0.003 + (sheets - i) * 0.003}
            // Turned, it lies on the inside of the front, the last on top.
            laid={0.025 + i * 0.003} />
        ))}
      </group>
      <group ref={front} position={[left, 0, 0.026]}>
        <mesh position={[COVER.w / 2, 0, 0]} castShadow receiveShadow
          material={[materials.card, materials.card, materials.card, materials.card, materials.front, materials.card]}>
          <boxGeometry args={[COVER.w, COVER.h, 0.009]} />
        </mesh>
      </group>
    </Holdable>
  )
}
