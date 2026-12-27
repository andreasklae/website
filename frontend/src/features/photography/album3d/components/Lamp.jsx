import { useThree } from '@react-three/fiber'
import { easing } from 'maath'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, Color, FrontSide } from 'three'
import { MODES, useAlbumStore } from '../lib/store'
import { WARM } from '../../../room/components/LampLight'
import { LAMPS, glowOf } from '../lib/lampLevel'
import { CORD_LEN, LAMP_Y, LAMP_Z, SHADE_RADIUS } from '../lib/lampPose'
import { useMotion } from '../lib/motion'
import { CEILING_Y } from '../lib/room'
import { bowlTexture, glowTexture, shineOf } from '../lib/shine'

/** The shade: bottle-green enamel outside, white inside, as these always were. */
const ENAMEL = new Color('#12301f')

/** How far the fitting rises out of shot while an album is being read. */
const STOW_HEIGHT = 2.6

/** Length of flex between the fitting and the ceiling rose. */
const FLEX_LEN = CEILING_Y - LAMP_Y

/** How its light is made: see LampLight. */
export const shelfLamp = (x) => ({
  position: [x, LAMP_Y, LAMP_Z],
  /**
   * Physical units, so this is not a 0-to-1 dial: illuminance falls off with the
   * square of the distance, and the lamp is a couple of metres from the shelf.
   */
  candela: 58,
  /** The size of the bulb, which is what softens its shadows. */
  bulb: 0.062,
  axis: [0, 1, 0],
  rim: [0.10, 0.36],
})

/** The fitting beside the bookcase. It burns while you are standing at the shelf. */
export default function Lamp({ x = 0 }) {
  const inside = useRef()
  const { gl } = useThree()
  const shine = useMemo(() => shineOf(gl), [gl])
  const glowMap = useMemo(() => glowTexture(), [])
  const bowl = useMemo(() => bowlTexture(), [])
  const glow = useRef()
  const filament = useRef()
  const shade = useRef()
  const fixture = useRef()

  const mode = useAlbumStore((s) => s.mode)
  // How brightly it burns, which moves nothing.
  useMotion((delta) => {
    let moving = false
    const out = glowOf(LAMPS.SHELF)
    if (filament.current) filament.current.color.set('#ffe2b8').multiplyScalar(0.03 + out * 2.4)
    if (glow.current) glow.current.opacity = out * 0.8
    if (inside.current) inside.current.color.set('#ffd6a0').multiplyScalar(0.02 + out * 1.15)
    if (shade.current) {
      shade.current.emissiveIntensity = out * 0.22
      shade.current.envMapIntensity = 0.12 + out * 0.9
    }

    // Once an album is out of the shelf the camera is looking past the lamp,
    // and a shade hanging across the page you are reading is just in the way.
    // The fitting lifts up out of shot; its light stays exactly where it was,
    // so nothing about the room's lighting changes as it goes.
    if (fixture.current) {
      moving = easing.damp(fixture.current.position, 'y', mode !== MODES.SHELF ? STOW_HEIGHT : 0, 0.5, delta) || moving
    }
    return moving
  })

  // Hung clear of the case, where it is in shot and the cord can be reached.
  // Off to one side rather than overhead so the shelf is lit across its face
  // rather than straight down it, and far enough forward to hang beside the
  // case rather than inside it. Its height is the most it can be given while
  // the bead on the end of the cord stays inside the frame — see
  // scripts/checkLampFraming.mjs, which solves that against the real shot
  // rather than trusting a screenshot of a half-eased camera.
  const y = LAMP_Y
  const z = LAMP_Z

  return (
    <group position={[x, y, z]}>
      <group ref={fixture}>
        {/* Swings from the ceiling, so it is built from there down. */}
        <group position={[0, FLEX_LEN, 0]}>
          <group position={[0, -FLEX_LEN, 0]}>
            <mesh position={[0, 0.03, 0]}>
              <sphereGeometry args={[0.062, 24, 18]} />
              <meshBasicMaterial ref={filament} />
            </mesh>
            {/* The haze around it. One small transparent square, where a bloom
                pass would be the whole screen several times over. */}
            <sprite scale={[2.3, 2.3, 1]} position={[0, -0.02, 0.12]} raycast={() => null}>
              <spriteMaterial
                ref={glow} map={glowMap} color={WARM} transparent opacity={0}
                blending={AdditiveBlending} depthWrite={false}
              />
            </sprite>

            <mesh position={[0, FLEX_LEN / 2 + 0.2, 0]}>
              <cylinderGeometry args={[0.009, 0.009, FLEX_LEN - 0.4, 6]} />
              <meshStandardMaterial color="#2e2721" roughness={0.9} />
            </mesh>

            {/* Two skins, so the outside is green and the inside is lit. */}
            <mesh position={[0, 0.06, 0]} scale={[1, 0.86, 1]}>
              <sphereGeometry args={[SHADE_RADIUS, 48, 20, 0, Math.PI * 2, 0.16, Math.PI * 0.4]} />
              <meshPhysicalMaterial
                ref={shade} color={ENAMEL} emissive={ENAMEL} emissiveIntensity={0}
                roughness={0.34} clearcoat={1} clearcoatRoughness={0.12} envMap={shine} side={FrontSide}
              />
            </mesh>
            <mesh position={[0, 0.06, 0]} scale={[0.985, 0.847, 0.985]}>
              <sphereGeometry args={[SHADE_RADIUS, 48, 16, 0, Math.PI * 2, 0.16, Math.PI * 0.4]} />
              {/* Painted, not lit: a hand's breadth from the bulb, lighting it
                  honestly leaves nothing but white. */}
              <meshBasicMaterial ref={inside} map={bowl} side={BackSide} />
            </mesh>
            {/* A rolled rim. */}
            <mesh position={[0, 0.06 + SHADE_RADIUS * 0.86 * Math.cos(0.16 + Math.PI * 0.4), 0]} rotation-x={Math.PI / 2}>
              <torusGeometry args={[SHADE_RADIUS * Math.sin(0.16 + Math.PI * 0.4), 0.008, 8, 48]} />
              <meshStandardMaterial color="#9c7a3e" roughness={0.3} metalness={0.9} envMap={shine} />
            </mesh>
            {/* The brass gallery and lampholder. */}
            <mesh position={[0, 0.355, 0]}>
              <cylinderGeometry args={[0.034, 0.066, 0.05, 28]} />
              <meshStandardMaterial color="#a8823f" roughness={0.26} metalness={0.95} envMap={shine} />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <cylinderGeometry args={[0.027, 0.031, 0.1, 24]} />
              <meshStandardMaterial color="#a8823f" roughness={0.26} metalness={0.95} envMap={shine} />
            </mesh>

            {/* The pull cord. Where you stand is what works the lamp, so it only hangs. */}
            <group position={[0.055, -CORD_LEN / 2, 0]}>
              <mesh>
                <cylinderGeometry args={[0.006, 0.006, CORD_LEN, 6]} />
                <meshStandardMaterial color="#d8c9ae" roughness={0.9} />
              </mesh>
              <mesh position={[0, -CORD_LEN / 2, 0]}>
                <sphereGeometry args={[0.032, 18, 14]} />
                <meshStandardMaterial color="#c9a86d" roughness={0.3} metalness={0.8} envMap={shine} />
              </mesh>
            </group>
          </group>
        </group>
        {/* The rose it hangs from. */}
        <mesh position={[0, FLEX_LEN, 0]}>
          <cylinderGeometry args={[0.11, 0.13, 0.05, 20]} />
          <meshStandardMaterial color="#d9d2c6" roughness={0.85} />
        </mesh>
      </group>
    </group>
  )
}
