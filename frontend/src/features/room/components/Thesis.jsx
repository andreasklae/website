import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { SHEET, canvasTexture, paintThesis } from '../lib/paper'
import { THESIS } from '../lib/things'
import Holdable, { flatOn } from './Holdable'

/** How thick it is so far. */
const THICK = 0.12

/** The cut edges of a hundred and some sheets. */
const paintEdge = (ctx, w, h) => {
  ctx.fillStyle = '#ece6d8'
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y++) {
    const n = Math.sin(y * 127.1) * 43758.5453
    ctx.fillStyle = `rgba(70,55,35,${(n - Math.floor(n)) * 0.3})`
    ctx.fillRect(0, y, w, 1)
  }
}

/** The master's thesis, as far as it has come: its front page, on the pile of the rest. */
export default function Thesis({ place }) {
  const parts = useMemo(() => {
    const front = inRoom(new MeshStandardMaterial({
      map: canvasTexture(1024, Math.round((1024 * SHEET.h) / SHEET.w), paintThesis), roughness: 0.62,
    }))
    const edge = inRoom(new MeshStandardMaterial({ map: canvasTexture(8, 64, paintEdge), roughness: 0.95 }))
    const tape = inRoom(new MeshStandardMaterial({ color: '#1d2430', roughness: 0.7 }))
    return { front, edge, tape, spine: new RoundedBoxGeometry(0.075, SHEET.h + 0.004, THICK + 0.012, 3, 0.012) }
  }, [])
  useEffect(() => () => {
    parts.front.map.dispose(); parts.edge.map.dispose()
    Object.values(parts).forEach((p) => p.dispose())
  }, [parts])
  const rest = useMemo(() => {
    const [x, y, z] = place.position
    return flatOn([x, y + THICK / 2 + 0.006, z], place.yaw)
  }, [place])

  const { front, edge, tape } = parts
  return (
    <Holdable id={THESIS} rest={rest} reach={[SHEET.w * 1.3, SHEET.h]} pad={1.3} middle={-0.12} turn={[0.55, 0.3]}>
      <mesh material={[edge, edge, edge, edge, front, edge]} castShadow receiveShadow>
        <boxGeometry args={[SHEET.w, SHEET.h, THICK]} />
      </mesh>
      <mesh geometry={parts.spine} material={tape} position={[-SHEET.w / 2 + 0.03, 0, 0]} castShadow receiveShadow />
    </Holdable>
  )
}
