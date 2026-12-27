import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial, MultiplyBlending } from 'three'
import { DESK } from '../lib/desk'
import { cable, desk } from '../lib/machine'
import { PLACES, useRoom } from '../lib/store'
import { wearTexture } from '../lib/wear'
import { lampLevel } from '../../photography/album3d/lib/lampLevel'
import { useMotion } from '../../photography/album3d/lib/motion'
import { FLOOR_Y } from '../../photography/album3d/lib/room'
import { inRoom, roomUniforms } from '../../photography/album3d/lib/roomLight'
import { shineOf } from '../../photography/album3d/lib/shine'

/** The lamp's flex, off the back of the desk. */
const lampLead = ([x, y, z], back) => cable([
  [x + 0.4, y + 0.04, z - 0.1], [x + 0.62, y + 0.024, z - 0.3], [x + 0.55, y + 0.024, z - 0.95],
  [x + 0.2, y + 0.024, z - 1.4], [x + 0.25, y + 0.024, back + 0.12], [x + 0.25, y - 0.4, back + 0.03],
], '#6d5230', 0.02)

export default function Desk({ layout, wood }) {
  const gl = useThree((s) => s.gl)
  const parts = useMemo(() => ({
    ...desk(), lead: lampLead(layout.lamp, layout.back), worn: wearTexture(),
  }), [layout])
  const materials = useMemo(() => ({
    brass: inRoom(new MeshStandardMaterial({
      color: '#a37a35', roughness: 0.34, metalness: 1, envMap: shineOf(gl),
    })),
    cloth: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })),
  }), [gl])
  useEffect(() => () => Object.values(parts).forEach((p) => p.dispose()), [parts])
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])

  // Brass has only the lit room to reflect.
  useMotion(() => { materials.brass.envMapIntensity = 0.08 + lampLevel.value * 0.6; return false })

  // The ambient light has to be shut out from under it.
  roomUniforms.uDesk.value.set(layout.left, layout.right, layout.back, layout.front)

  // At the desk the wood is not empty room; close up on the screen it is.
  const onClick = () => { if (useRoom.getState().place === PLACES.SCREEN) useRoom.getState().back() }

  return (
    <group onClick={onClick}>
      <mesh geometry={parts.wood} material={wood} castShadow receiveShadow
        position={[layout.left, FLOOR_Y, layout.back]} />
      <mesh geometry={parts.brass} material={materials.brass} position={[layout.left, FLOOR_Y, layout.back]} />
      <mesh geometry={parts.lead} material={materials.cloth} receiveShadow />
      <mesh rotation-x={-Math.PI / 2} renderOrder={1} raycast={() => null}
        position={[(layout.left + layout.right) / 2, DESK.top + 0.002, (layout.back + layout.front) / 2]}>
        <planeGeometry args={[DESK.w - 0.06, DESK.depth - 0.06]} />
        <meshBasicMaterial map={parts.worn} blending={MultiplyBlending} premultipliedAlpha transparent
          toneMapped={false} depthWrite={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
  )
}
