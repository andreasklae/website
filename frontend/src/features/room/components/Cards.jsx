import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MeshStandardMaterial } from 'three'
import { lampLevel } from '../../photography/album3d/lib/lampLevel'
import { prefersReducedMotion, useMotion } from '../../photography/album3d/lib/motion'
import { inRoom } from '../../photography/album3d/lib/roomLight'
import { shineOf } from '../../photography/album3d/lib/shine'
import { DRUM, PRINT, behind, cardGeometry, frame, leanOf, otherCards, paintCards } from '../lib/cardIndex'
import { CONTACTS, cardOf } from '../lib/contacts'
import { actOnCard, hand, turnHeld } from '../lib/held'
import { canvasTexture } from '../lib/paper'
import { useRoom } from '../lib/store'
import { CARDS } from '../lib/things'
import Holdable from './Holdable'

const COUNT = CONTACTS.length

/** The card index: one card for each way of reaching him, and round again. */
export default function Cards({ place, language }) {
  const gl = useThree((s) => s.gl)
  const held = useRoom((s) => s.held === CARDS)
  const leaf = useRoom((s) => (s.held === CARDS ? s.leaf : 0))
  const cards = useRef([])
  const s = useRef({ at: 0 }).current

  const parts = useMemo(() => ({
    ...frame(), others: otherCards(), cards: CONTACTS.map((_, i) => cardGeometry(i)),
  }), [])
  const print = useMemo(() => canvasTexture(PRINT.w, PRINT.h * PRINT.rows, (ctx) => paintCards(ctx, language)), [language])
  const materials = useMemo(() => ({
    dull: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })),
    bright: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 1, envMap: shineOf(gl) })),
    blank: inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })),
    card: inRoom(new MeshStandardMaterial({ roughness: 0.82 })),
  }), [gl])
  materials.card.map = print
  useEffect(() => () => print.dispose(), [print])
  useEffect(() => () => {
    [parts.dull, parts.bright, parts.others, ...parts.cards].forEach((g) => g.dispose())
    Object.values(materials).forEach((m) => m.dispose())
  }, [parts, materials])

  const pose = () => cards.current.forEach((c, i) => { c.rotation.x = leanOf(behind(i, s.at, COUNT), COUNT) })
  // However many times round it has been, it goes back to the first card the short way.
  useEffect(() => { s.at -= COUNT * Math.round((s.at - leaf) / COUNT) }, [held])
  useMotion((delta) => {
    materials.bright.envMapIntensity = 0.06 + Math.max(lampLevel.value, hand.t) * 0.8
    if (s.at === leaf) return false
    const gap = leaf - s.at
    const step = delta * Math.max(2.2, Math.abs(gap) * 3.5)
    s.at = prefersReducedMotion() || Math.abs(gap) <= step ? leaf : s.at + Math.sign(gap) * step
    pose()
    return true
  }, { casts: true })
  useEffect(pose, [])

  const rest = useMemo(() => ({ position: place.position, rotation: [0, place.yaw, 0], scale: 0.86 }), [place])
  return (
    <Holdable id={CARDS} rest={rest} reach={[1.2, 0.86]} pad={1.2} lean={0.1} middle={0.4} turn={[0.13, 0.07]}
      onUse={() => turnHeld(1)}>
      <group>
        <mesh geometry={parts.dull} material={materials.dull} castShadow receiveShadow />
        <mesh geometry={parts.bright} material={materials.bright} />
        <mesh geometry={parts.others} material={materials.blank} castShadow receiveShadow />
        {parts.cards.map((g, i) => (
          <mesh key={i} ref={(m) => { cards.current[i] = m }} geometry={g} material={materials.card}
            position-y={DRUM.y} castShadow receiveShadow
            onClick={(e) => {
              if (useRoom.getState().held !== CARDS) return
              e.stopPropagation()
              if (i === cardOf(leaf)) actOnCard()
              else turnHeld(Math.sign(behind(i, leaf, COUNT)))
            }} />
        ))}
      </group>
    </Holdable>
  )
}
