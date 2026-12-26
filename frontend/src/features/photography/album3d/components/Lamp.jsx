import { useThree } from '@react-three/fiber'
import { easing } from 'maath'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AdditiveBlending, BackSide, Color, FrontSide } from 'three'
import { MODES, useAlbumStore } from '../lib/store'
import { lampLevel } from '../lib/lampLevel'
import { CORD_LEN, LAMP_Y, LAMP_Z, SHADE_RADIUS } from '../lib/lampPose'
import { useMotion } from '../lib/motion'
import { CEILING_Y } from '../lib/room'
import { roomUniforms } from '../lib/roomLight'
import { bowlTexture, glowTexture, shineOf } from '../lib/shine'

/** Seconds of darkness before the lamp is switched on. */
const SWITCH_ON_AT = 2.2
/** How long the filament takes to come up to temperature. */
const WARM_UP = 1.5

const WARM = new Color('#ffc78e')

/** The shade: bottle-green enamel outside, white inside, as these always were. */
const ENAMEL = new Color('#12301f')

/** How far the fitting rises out of shot while an album is being read. */
const STOW_HEIGHT = 2.6

/** Length of flex between the fitting and the ceiling rose. */
const FLEX_LEN = CEILING_Y - LAMP_Y

/**
 * Peak output, in candela.
 *
 * three.js has used physical light units since r155, so this is not a 0-to-1
 * dial: illuminance falls off with the square of the distance, and the lamp is
 * a couple of metres from the shelf. Small numbers here leave the room black.
 */
const LAMP_CANDELA = 58

/** The size of the bulb, which is what softens its shadows. */
const BULB = 0.062

/** How the fitting swings: gravity over the length of its flex, and air. */
const SWING = { pull: 0.034, stiffness: 7.5, drag: 0.85 }

/**
 * The room's only real light: a warm lamp off to the right of the bookcase.
 *
 * It starts off. Everything is lit by a dim ambient until it comes on, so the
 * lamp genuinely does the lighting rather than adding a tint on top of a scene
 * that was already bright — the shelf is gloomy first, then warm.
 */
export default function Lamp({ x = 0 }) {
  const light = useRef()
  const inside = useRef()
  const pendulum = useRef()
  const swing = useRef({ angle: 0, speed: 0, x: 0, y: 0 }).current
  const { gl, invalidate } = useThree()
  const shine = useMemo(() => shineOf(gl), [gl])
  const glowMap = useMemo(() => glowTexture(), [])
  const bowl = useMemo(() => bowlTexture(), [])
  const glow = useRef()
  const filament = useRef()
  const cord = useRef()
  const shade = useRef()
  const fixture = useRef()
  const elapsed = useRef(0)
  const level = useRef(0)
  const placed = useRef(false)

  const lampOn = useAlbumStore((s) => s.lampOn)
  const mode = useAlbumStore((s) => s.mode)
  const setLamp = useAlbumStore((s) => s.setLamp)
  const toggleLamp = useAlbumStore((s) => s.toggleLamp)
  const [pulled, setPulled] = useState(0)

  // Comes on by itself shortly after the page opens, unless it has already
  // been switched by hand.
  const touched = useRef(false)
  useEffect(() => {
    const t = setTimeout(() => { if (!touched.current) setLamp(true) }, SWITCH_ON_AT * 1000)
    return () => clearTimeout(t)
  }, [setLamp])

  const pull = (e) => {
    e.stopPropagation()
    touched.current = true
    setPulled(1)
    toggleLamp()
    // A tug on the cord is a tug on the lamp.
    swing.speed += SWING.pull * Math.sqrt(SWING.stiffness) * 2
    invalidate()
    setTimeout(() => setPulled(0), 180)
  }

  // The light itself, and everything that throws a shadow by it.
  useMotion((delta) => {
    // A damped pendulum. It stops, rather than going on for ever too small to
    // see: while it moves, the whole room has to be lit again every frame.
    if (Math.abs(swing.angle) < 0.0004 && Math.abs(swing.speed) < 0.0012) {
      if (swing.angle === 0 && placed.current) return false
      swing.angle = swing.speed = 0
    } else {
      swing.speed -= (swing.angle * SWING.stiffness + swing.speed * SWING.drag) * delta
      swing.angle += swing.speed * delta
    }
    placed.current = true
    const { angle } = swing
    if (pendulum.current) pendulum.current.rotation.z = angle
    if (light.current) {
      light.current.position.set(Math.sin(angle) * FLEX_LEN, FLEX_LEN * (1 - Math.cos(angle)), 0)
    }
    roomUniforms.uLampAxis.value.set(-Math.sin(angle), Math.cos(angle), 0)
    return true
  }, { casts: true })

  // How brightly it burns, which moves nothing.
  useMotion((delta) => {
    let moving = false
    const target = lampOn ? 1 : 0
    if (level.current !== target) {
      moving = true
      elapsed.current += delta
      // Swells rather than snapping on. Switching it off lets it die away a
      // little faster than it came up, as a warm filament does.
      const rate = delta / (lampOn ? WARM_UP : WARM_UP * 0.55)
      level.current += Math.sign(target - level.current) * Math.min(rate, Math.abs(target - level.current))
    }

    const t = level.current
    const eased = t * t * (3 - 2 * t)
    // A small flicker as the filament catches.
    const catching = lampOn && t > 0 && t < 0.45
    const out = eased * (catching ? 1 + Math.sin(elapsed.current * 46) * 0.14 * (1 - t / 0.45) : 1)

    lampLevel.value = out
    roomUniforms.uLamp.value = out
    if (light.current) light.current.intensity = out * LAMP_CANDELA
    if (filament.current) filament.current.color.set('#ffe2b8').multiplyScalar(0.03 + out * 2.4)
    if (glow.current) glow.current.opacity = out * 0.8
    if (inside.current) inside.current.color.set('#ffd6a0').multiplyScalar(0.02 + out * 1.15)
    if (shade.current) {
      shade.current.emissiveIntensity = out * 0.22
      shade.current.envMapIntensity = 0.12 + out * 0.9
    }
    if (cord.current) moving = easing.damp(cord.current.position, 'y', -CORD_LEN / 2 - pulled * 0.09, 0.08, delta) || moving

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
      {/* OUTSIDE the fitting, which rises out of shot while an album is being
          read: the room's lighting must not change when it does. */}
      <pointLight
        ref={light}
        color={WARM}
        intensity={0}
        decay={2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={0.25}
        shadow-camera-far={18}
        shadow-bias={0.012}
        shadow-normalBias={0.012}
        shadow-radius={BULB}
      />

      <group ref={fixture}>
        {/* Swings from the ceiling, so it is built from there down. */}
        <group ref={pendulum} position={[0, FLEX_LEN, 0]}>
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

            {/* The pull cord. Generously sized where you grab it, since a two-
                centimetre string is not something anyone can hit with a pointer. */}
            <group ref={cord} position={[0.055, -CORD_LEN / 2, 0]}>
              <mesh>
                <cylinderGeometry args={[0.006, 0.006, CORD_LEN, 6]} />
                <meshStandardMaterial color="#d8c9ae" roughness={0.9} />
              </mesh>
              <mesh position={[0, -CORD_LEN / 2, 0]}>
                <sphereGeometry args={[0.032, 18, 14]} />
                <meshStandardMaterial color="#c9a86d" roughness={0.3} metalness={0.8} envMap={shine} />
              </mesh>
              <mesh
                visible={false}
                position={[0, -CORD_LEN / 2, 0]}
                onClick={pull}
                onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
                onPointerOut={(e) => { e.stopPropagation(); document.body.style.cursor = '' }}
              >
                <sphereGeometry args={[0.13, 10, 8]} />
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
