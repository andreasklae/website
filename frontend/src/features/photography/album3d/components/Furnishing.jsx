import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { otherBooks } from '../lib/furnish'
import { inRoom } from '../lib/roomLight'

/** The other books in the case: one mesh, which never moves. */
export default function Furnishing({ left, right }) {
  const books = useMemo(() => otherBooks(left, right), [left, right])
  const cloth = useMemo(() => inRoom(new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })), [])
  useEffect(() => () => books.dispose(), [books])
  useEffect(() => () => cloth.dispose(), [cloth])
  return <mesh geometry={books} material={cloth} castShadow receiveShadow />
}
