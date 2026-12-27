// Moulded shapes: a rounded outline swept from one size to another.

import { BufferGeometry, Float32BufferAttribute } from 'three'

/** A rounded rectangle at height `z`, its points going round anticlockwise. */
export function ring(w, h, r, z, { x = 0, y = 0, n = 6 } = {}) {
  const pts = []
  for (const [sx, sy, a0] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) {
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + (i / n) * 90) * Math.PI) / 180
      pts.push([x + sx * (w / 2 - r) + Math.cos(a) * r, y + sy * (h / 2 - r) + Math.sin(a) * r, z])
    }
  }
  return pts
}

/**
 * Skins a grid of points, rows by columns, wound so that rows run back to front
 * and columns anticlockwise. Edges sharper than `crease` stay edges; anything
 * gentler is shaded as one curve. `round` joins the last column to the first.
 *
 * three can do this to any mesh, by looking up every corner by its position.
 * Here it is known which faces meet at a corner, and that is twenty times as
 * fast, which matters while the room is being built.
 */
export function skin(rows, { round = false, crease = 0.7 } = {}, into = { position: [], normal: [] }) {
  const m = rows.length - 1
  const n = round ? rows[0].length : rows[0].length - 1
  const at = (i, j) => rows[i][j % rows[0].length]
  const face = new Float32Array(m * n * 3)
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      // From the diagonals, so that a side of no length does no harm.
      const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)]
      const [ux, uy, uz] = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
      const [vx, vy, vz] = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]
      const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
      const l = Math.hypot(x, y, z) || 1
      face.set([x / l, y / l, z / l], (i * n + j) * 3)
    }
  }
  const least = Math.cos(crease)
  const { position, normal } = into
  const corner = (i, j, ci, cj) => {
    const f = (i * n + j) * 3
    const [fx, fy, fz] = [face[f], face[f + 1], face[f + 2]]
    let [x, y, z] = [0, 0, 0]
    for (const p of [ci - 1, ci]) {
      if (p < 0 || p >= m) continue
      for (const q0 of [cj - 1, cj]) {
        const q = round ? (q0 + n) % n : q0
        if (q < 0 || q >= n) continue
        const g = (p * n + q) * 3
        if (face[g] * fx + face[g + 1] * fy + face[g + 2] * fz < least) continue
        x += face[g]; y += face[g + 1]; z += face[g + 2]
      }
    }
    const l = Math.hypot(x, y, z)
    position.push(...at(ci, cj))
    if (l) normal.push(x / l, y / l, z / l)
    else normal.push(fx, fy, fz)
  }
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      for (const [ci, cj] of [[i, j], [i, j + 1], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) corner(i, j, ci, cj)
    }
  }
  return into
}

export function solid({ position, normal }) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2))
  return g
}

/** Skins a run of rings from back to front. `caps` closes [first, last]; both are flat. */
export function loft(rings, caps = [true, true], crease = 0.7) {
  const made = skin(rings, { round: true, crease })
  const cap = (pts, back) => {
    const n = pts.length
    const mid = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / n)
    for (let j = 0; j < n; j++) {
      const [a, b] = [pts[j], pts[(j + 1) % n]]
      made.position.push(...mid, ...(back ? b : a), ...(back ? a : b))
      made.normal.push(...(back ? [0, 0, -1, 0, 0, -1, 0, 0, -1] : [0, 0, 1, 0, 0, 1, 0, 0, 1]))
    }
  }
  if (caps[0]) cap(rings[0], true)
  if (caps[1]) cap(rings[rings.length - 1], false)
  return solid(made)
}
