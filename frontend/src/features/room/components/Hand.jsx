import { useRef } from 'react'
import { Mesh } from 'three'
import { useRoom } from '../lib/store'
import { cursor } from '../lib/pointing'
import { hand } from '../lib/held'
import { useMotion } from '../../photography/album3d/lib/motion'

const { raycast } = Mesh.prototype
const nothing = () => {}

/**
 * What it takes to look at something in your hand: light to see it by, since
 * you hold it well away from the lamp, and the rest of the room a little darker
 * behind it. Clicking the room behind it puts it back.
 */
export default function Hand() {
  const light = useRef()
  const shade = useRef()
  const held = useRoom((s) => s.held !== null)

  useMotion((delta, { camera }) => {
    const goal = Number(held)
    const still = hand.t === goal
    hand.t += Math.sign(goal - hand.t) * Math.min(Math.abs(goal - hand.t), delta / 0.8)
    const t = hand.t * hand.t * (3 - 2 * hand.t)
    light.current.intensity = t * 9 * (hand.distance / 3) ** 2
    shade.current.visible = hand.t > 0
    shade.current.material.opacity = t * 0.5
    if (hand.t > 0) {
      // Over your left shoulder.
      light.current.position.set(-0.9, 1.1, 0.4).applyMatrix4(camera.matrixWorld)
      shade.current.quaternion.copy(camera.quaternion)
      shade.current.position.set(0, 0, -hand.distance - 1.3).applyMatrix4(camera.matrixWorld)
    }
    return !still
  })

  return (
    <>
      <pointLight ref={light} color="#ffeedb" intensity={0} decay={2} distance={7} />
      <mesh
        ref={shade} visible={false} renderOrder={5}
        // Not being drawn does not stop it being clicked. Left in the way, it
        // swallowed every click on what was behind the last place it stood.
        raycast={held ? raycast : nothing}
        onClick={(e) => { e.stopPropagation(); useRoom.getState().back() }}
        onPointerMove={(e) => { e.stopPropagation(); cursor(false) }}
      >
        <planeGeometry args={[14, 9]} />
        <meshBasicMaterial color="#050403" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  )
}
