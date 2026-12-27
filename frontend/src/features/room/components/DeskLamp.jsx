import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, FrontSide, MeshStandardMaterial } from 'three'
import { LAMPS, glowOf, lampLevel } from '../../photography/album3d/lib/lampLevel'
import { useMotion } from '../../photography/album3d/lib/motion'
import { glowTexture, shineOf } from '../../photography/album3d/lib/shine'
import { GLASS_SHADE, YAW, brass, litGlass, shadeGeometry } from '../lib/bankersLamp'

const nothing = () => null

/** The green lamp on the desk. It burns while you are at the desk. */
export default function DeskLamp({ foot }) {
  const gl = useThree((s) => s.gl)
  const shine = useMemo(() => shineOf(gl), [gl])
  const parts = useMemo(() => ({
    ...brass(), glass: shadeGeometry(), lining: shadeGeometry(0.012), lit: litGlass(), haze: glowTexture(),
  }), [])
  const metal = useMemo(() => new MeshStandardMaterial({
    color: '#d9a94a', roughness: 0.17, metalness: 1, envMap: shine,
  }), [shine])
  useEffect(() => () => metal.dispose(), [metal])
  useEffect(() => () => Object.values(parts).forEach((p) => p.dispose()), [parts])

  const glass = useRef()
  const lining = useRef()
  const haze = useRef()
  const was = useRef({ own: -1, any: -1 }).current

  useMotion(() => {
    const own = glowOf(LAMPS.DESK)
    const any = lampLevel.value
    if (was.own === own && was.any === any) return false
    was.own = own
    was.any = any
    glass.current.emissiveIntensity = own * 1.15
    // What it reflects is the lit room, so it goes dark with it.
    glass.current.envMapIntensity = 0.1 + any * 0.7
    metal.envMapIntensity = 0.1 + any * 0.75
    lining.current.color.set('#ffdca8').multiplyScalar(0.015 + own * 1.2)
    haze.current.opacity = own * 0.34
    return false
  })

  return (
    <group position={foot} rotation-y={YAW}>
      <mesh geometry={parts.foot} material={metal} castShadow receiveShadow raycast={nothing} />
      <mesh geometry={parts.stem} material={metal} raycast={nothing} />
      {/* It throws no shadow of its own: where it cuts the light is worked out
          instead, by LampLight, since the bulb is inside it. */}
      <group position={[0, GLASS_SHADE.y, 0]} rotation-x={-GLASS_SHADE.tilt}>
        <mesh geometry={parts.glass} raycast={nothing}>
          <meshPhysicalMaterial ref={glass} color="#0a3d17" emissive="#ffffff" emissiveMap={parts.lit}
            emissiveIntensity={0} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05}
            envMap={shine} side={FrontSide} />
        </mesh>
        <mesh geometry={parts.lining} raycast={nothing}>
          <meshBasicMaterial ref={lining} side={BackSide} />
        </mesh>
      </group>
      <sprite position={[0, GLASS_SHADE.y + 0.02, 0.1]} scale={[2.6, 1.9, 1]} raycast={nothing}>
        <spriteMaterial ref={haze} map={parts.haze} color="#a8d870" transparent opacity={0}
          blending={AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  )
}
