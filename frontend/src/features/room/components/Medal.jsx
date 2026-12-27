import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  CylinderGeometry, DoubleSide, Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, RepeatWrapping, SphereGeometry, Vector2,
} from 'three'
import { Assembly } from '../../photography/album3d/lib/assemble'
import { lampLevel } from '../../photography/album3d/lib/lampLevel'
import { normalFromCanvas } from '../../photography/album3d/lib/material'
import { useMotion } from '../../photography/album3d/lib/motion'
import { BAY_HEIGHT, CASE_BACK_Z, SHELF_FLOOR_Y } from '../../photography/album3d/lib/room'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { shineOf } from '../../photography/album3d/lib/shine'
import { painted, wrapped } from '../../photography/album3d/lib/surfaces'
import { hand } from '../lib/held'
import {
  DROP, GOLD, PLATE_PX, SLOT, medalBody, medalFace, medalPlate, paintFace, paintPlate, paintRelief, paintRibbon, ribbon,
} from '../lib/medal'
import { canvasTexture } from '../lib/paper'
import { MEDAL } from '../lib/things'
import Holdable from './Holdable'

const PX = 1024
const BACK_PX = 512
/** How far below the board above it hangs, how far out from the back, and how it has come to hang. */
const DOWN = 0.14
const OUT = 0.08
const TURN = 0.05

/** A little brass rail on the back of the case. Origin at the middle of its bar. */
function rail() {
  const build = new Assembly()
  const put = (g, m) => { build.add(g, m); g.dispose() }
  put(new CylinderGeometry(0.009, 0.009, 0.23, 12), new Matrix4().makeRotationZ(Math.PI / 2))
  for (const s of [-1, 1]) {
    put(new SphereGeometry(0.015, 16, 12), new Matrix4().makeTranslation(s * 0.115, 0, 0))
    put(new CylinderGeometry(0.007, 0.007, OUT, 10), new Matrix4().makeRotationX(Math.PI / 2).setPosition(s * 0.1, 0, -OUT / 2))
    put(new CylinderGeometry(0.022, 0.024, 0.008, 20), new Matrix4().makeRotationX(Math.PI / 2).setPosition(s * 0.1, 0, 0.004 - OUT))
  }
  return build.build()
}

/** His medal, hanging on the back of the case over the bottle. */
export default function Medal({ x }) {
  const gl = useThree((s) => s.gl)
  const parts = useMemo(() => ({
    body: medalBody(), front: medalFace(), back: medalFace(true), plate: medalPlate(), ribbon: ribbon(), rail: rail(),
  }), [])
  const materials = useMemo(() => {
    const relief = (back, px) => wrapped(normalFromCanvas(painted(px, px, (ctx, s) => paintRelief(ctx, s, back)), 2.6), [1, 1])
    const gold = (more) => inRoom(new MeshStandardMaterial({
      color: GOLD, roughness: 0.32, metalness: 0.86, envMap: shineOf(gl), ...more,
    }))
    const weave = canvasTexture(128, 256, paintRibbon)
    weave.wrapT = RepeatWrapping
    weave.repeat.y = 2.5
    const [w, h] = PLATE_PX
    const finish = canvasTexture(w, h, (ctx) => paintPlate(ctx, w, h, 'finish'))
    finish.colorSpace = NoColorSpace
    return {
      body: gold({ roughness: 0.2, metalness: 0.7 }),
      front: gold({ color: '#ffffff', map: canvasTexture(PX, PX, paintFace), metalness: 0.6, normalMap: relief(false, PX), normalScale: new Vector2(1, 1) }),
      // Glassy: enamel throws back a good deal more than paint would.
      plate: inRoom(new MeshPhysicalMaterial({
        map: canvasTexture(w, h, (ctx) => paintPlate(ctx, w, h, 'colour')),
        roughness: 1, metalness: 1, roughnessMap: finish, metalnessMap: finish, ior: 2.3,
        normalMap: wrapped(normalFromCanvas(painted(w, h, (ctx) => paintPlate(ctx, w, h, 'height')), 1.5), [1, 1]),
        envMap: shineOf(gl),
      })),
      back: gold({ metalness: 0.6, normalMap: relief(true, BACK_PX), normalScale: new Vector2(1, 1) }),
      ribbon: inRoom(new MeshStandardMaterial({ map: weave, roughness: 0.55, side: DoubleSide })),
    }
  }, [gl])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  useEffect(() => () => Object.values(materials).forEach((m) => {
    m.map?.dispose(); m.normalMap?.dispose(); m.metalnessMap?.dispose(); m.dispose()
  }), [materials])

  useMotion(() => {
    const shine = 0.08 + Math.max(lampLevel.value, hand.t) * 1.15
    for (const m of [materials.body, materials.front, materials.back]) m.envMapIntensity = shine
    materials.plate.envMapIntensity = shine * 2
    return false
  })

  const top = SHELF_FLOOR_Y + BAY_HEIGHT - DOWN
  const z = CASE_BACK_Z + OUT
  const rest = useMemo(() => ({
    position: [x, top + 0.009 - 0.03 - DROP - SLOT.y, z], rotation: [0, TURN, 0],
  }), [x, top, z])

  return (
    <>
      <mesh geometry={parts.rail} material={materials.body} position={[x, top, z]} castShadow />
      <Holdable id={MEDAL} rest={rest} reach={[0.56, 0.5]} pad={1.35} turn={[2.4, 0.7]} lift={0.03} arc={0}>
        <mesh geometry={parts.body} material={materials.body} castShadow receiveShadow />
        <mesh geometry={parts.front} material={materials.front} receiveShadow />
        <mesh geometry={parts.plate} material={materials.plate} receiveShadow />
        {/* Shadows are drawn from the sides turned away from the lamp. Without this one the medal's is a ring. */}
        <mesh geometry={parts.back} material={materials.back} castShadow receiveShadow />
        <mesh geometry={parts.ribbon} material={materials.ribbon} castShadow receiveShadow />
      </Holdable>
    </>
  )
}
