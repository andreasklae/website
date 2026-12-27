// Builds many small solids into one mesh, coloured per part.

import { Color, Float32BufferAttribute, Matrix4 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export class Assembly {
  parts = []

  /** Adds a copy of `geometry`, placed by `matrix`, in one colour. */
  add(geometry, matrix = new Matrix4(), colour = '#ffffff', uv = null) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    g.clearGroups()
    // A projector is worked out before the part is turned, so grain follows
    // the plank it is on.
    if (uv) uv(g)
    g.applyMatrix4(matrix)
    const c = new Color(colour)
    const own = g.attributes.color
    const n = g.attributes.position.count
    const colours = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      c.toArray(colours, i * 3)
      // What the projector tinted it, such as where an edge has worn.
      if (own) for (let k = 0; k < 3; k++) colours[i * 3 + k] *= own.array[i * 3 + k]
    }
    g.setAttribute('color', new Float32BufferAttribute(colours, 3))
    this.parts.push(g)
    return this
  }

  build() {
    const merged = mergeGeometries(this.parts)
    this.parts.forEach((g) => g.dispose())
    this.parts = []
    return merged
  }
}
