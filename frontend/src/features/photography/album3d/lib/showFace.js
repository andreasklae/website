import { FACE_H, FACE_W } from './faceCanvas'

const PAPER = '#efeae0'

/** Puts a painted face on a page material, or bare paper if there is none yet. */
export function showFace(material, entry) {
  const texture = entry?.ready ? entry.texture : null
  if (material.map !== texture) {
    // Only the first and last of these change the shader; swapping one picture
    // for another is free.
    if (Boolean(material.map) !== Boolean(texture)) material.needsUpdate = true
    material.map = texture
    material.color.set(texture ? '#ffffff' : PAPER)
  }
  const prints = material.userData.print.value
  const photographs = texture
    ? entry.hitboxes.filter((h) => h.slot.kind === 'photo' || h.slot.kind === 'stack')
    : []
  prints.forEach((print, i) => {
    const r = photographs[i]?.rect
    if (!r) { print.set(2, 2, 2, 2); return }
    // The white border is part of the print. It is deeper at the foot.
    const pad = Math.min(r.w, r.h) * 0.045
    print.set(
      (r.x - pad) / FACE_W, 1 - (r.y + r.h + pad * 1.6) / FACE_H,
      (r.x + r.w + pad) / FACE_W, 1 - (r.y - pad) / FACE_H
    )
  })
}
