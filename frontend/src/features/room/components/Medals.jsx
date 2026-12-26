import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CylinderGeometry, DoubleSide, Matrix4, MeshStandardMaterial, RepeatWrapping, SphereGeometry, Vector2 } from 'three'
import { Assembly } from '../../photography/album3d/lib/assemble'
import { lampLevel } from '../../photography/album3d/lib/lampLevel'
import { normalFromCanvas } from '../../photography/album3d/lib/material'
import { useMotion } from '../../photography/album3d/lib/motion'
import { BAY_HEIGHT, CASE_FRONT_Z, SHELF_FLOOR_Y } from '../../photography/album3d/lib/room'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { shineOf } from '../../photography/album3d/lib/shine'
import { painted, wrapped } from '../../photography/album3d/lib/surfaces'
import { hand } from '../lib/held'
import { DROP, GOLD, SLOT, medalBody, medalFace, paintEnamel, paintRelief, paintRibbon, ribbon } from '../lib/medal'
import { canvasTexture } from '../lib/paper'
import { MEDALS } from '../lib/things'
import Holdable from './Holdable'

const PX = 1024
const BACK_PX = 512
/** How far below the board above they hang, and how each has come to hang. */
const PEG = 0.075
const HANGS = [{ x: -0.43, turn: 0.14 }, { x: 0, turn: -0.1 }, { x: 0.42, turn: 0.05 }]

/** Pegs under the board, bent like cup hooks. Origin at the bend. */
function pegs() {
  const build = new Assembly()
  for (const { x } of HANGS) {
    const post = new CylinderGeometry(0.009, 0.009, PEG, 10)
    build.add(post, new Matrix4().makeTranslation(x, PEG / 2, -0.095))
    const arm = new CylinderGeometry(0.009, 0.009, 0.2, 10)
    build.add(arm, new Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 0, 0))
    const knob = new SphereGeometry(0.017, 14, 10)
    build.add(knob, new Matrix4().makeTranslation(x, 0, 0.1))
    ;[post, arm, knob].forEach((g) => g.dispose())
  }
  return build.build()
}

/** Three medals hanging under the board over the bottle. */
export default function Medals({ x }) {
  const gl = useThree((s) => s.gl)
  const parts = useMemo(() => ({
    body: medalBody(), front: medalFace(), back: medalFace(true), ribbon: ribbon(), pegs: pegs(),
  }), [])
  const materials = useMemo(() => {
    const relief = (back, px) => wrapped(normalFromCanvas(painted(px, px, (ctx, s) => paintRelief(ctx, s, back)), 2.6), [1, 1])
    const gold = (more) => inRoom(new MeshStandardMaterial({
      color: GOLD, roughness: 0.32, metalness: 0.86, envMap: shineOf(gl), ...more,
    }))
    const weave = canvasTexture(128, 256, paintRibbon)
    weave.wrapT = RepeatWrapping
    weave.repeat.y = 2.5
    return {
      body: gold({ roughness: 0.2 }),
      front: gold({ color: '#ffffff', map: canvasTexture(PX, PX, paintEnamel), normalMap: relief(false, PX), normalScale: new Vector2(1, 1) }),
      back: gold({ normalMap: relief(true, BACK_PX), normalScale: new Vector2(1, 1) }),
      ribbon: inRoom(new MeshStandardMaterial({ map: weave, roughness: 0.55, side: DoubleSide })),
    }
  }, [gl])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  useEffect(() => () => Object.values(materials).forEach((m) => {
    m.map?.dispose(); m.normalMap?.dispose(); m.dispose()
  }), [materials])

  useMotion(() => {
    const shine = 0.08 + Math.max(lampLevel.value, hand.t) * 1.15
    for (const m of [materials.body, materials.front, materials.back]) m.envMapIntensity = shine
    return false
  })

  const top = SHELF_FLOOR_Y + BAY_HEIGHT - PEG
  const z = CASE_FRONT_Z - 0.2
  const rests = useMemo(() => HANGS.map(({ x: dx, turn }) => ({
    position: [x + dx, top + 0.009 - 0.03 - DROP - SLOT.y, z], rotation: [0, turn, 0],
  })), [x, top, z])

  return (
    <>
      <mesh geometry={parts.pegs} material={materials.body} position={[x, top, z]} castShadow />
      {MEDALS.map((id, i) => (
        <Holdable key={id} id={id} rest={rests[i]} reach={[0.56, 0.5]} pad={1.35} turn={[2.4, 0.7]} lift={0.03}>
          <mesh geometry={parts.body} material={materials.body} castShadow receiveShadow />
          <mesh geometry={parts.front} material={materials.front} castShadow receiveShadow />
          <mesh geometry={parts.back} material={materials.back} receiveShadow />
          <mesh geometry={parts.ribbon} material={materials.ribbon} castShadow receiveShadow />
        </Holdable>
      ))}
    </>
  )
}
