// The bottle: its glass, the sea in it, and what it lies on.
//
// It lies along x with its neck to the right. Origin at the middle of its body.

import {
  BufferGeometry, Color, CustomBlending, CylinderGeometry, DoubleSide, ExtrudeGeometry,
  Float32BufferAttribute, LatheGeometry, Matrix4, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Shape, SplineCurve, TorusGeometry, Vector2,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { grain } from '../../photography/album3d/lib/joinery.js'

/** The sea's level, below the middle. */
export const SEA = -0.115
export const OUTSIDE = { r: 0.3, left: -0.55, right: 0.92 }

const alongX = new Matrix4().makeRotationZ(-Math.PI / 2)

/** Its outline, from the middle of the foot to the lip, as [out, along]. */
const BODY = [
  [0.001, -0.5], [0.1, -0.506], [0.19, -0.53], [0.245, -0.547], [0.283, -0.53], [0.299, -0.48], [0.3, -0.4],
  [0.3, -0.1], [0.3, 0.2], [0.3, 0.34], [0.293, 0.43], [0.262, 0.515], [0.2, 0.585], [0.14, 0.64], [0.108, 0.7],
  [0.1, 0.77], [0.1, 0.86],
]
const LIP = [[0.102, 0.868], [0.122, 0.874], [0.127, 0.89], [0.122, 0.908], [0.108, 0.915], [0.09, 0.91]]
const outline = new SplineCurve(BODY.map(([r, x]) => new Vector2(r, x))).getSpacedPoints(110)

export function glassGeometry() {
  const g = new LatheGeometry([...outline, ...LIP.map(([r, x]) => new Vector2(r, x))], 96)
  return g.applyMatrix4(alongX)
}

/** How far out the glass is, on the inside, at a place along it. */
export function inside(x) {
  // Past the turn of the foot, where the outline doubles back.
  const start = outline.reduce((low, p, i) => (p.y < outline[low].y ? i : low), 0)
  for (let i = start; i + 1 < outline.length; i++) {
    const [a, b] = [outline[i], outline[i + 1]]
    if (x <= b.y) return a.x + ((b.x - a.x) * Math.max(0, x - a.y)) / (b.y - a.y) - 0.008
  }
  return 0.09
}

/** The cork, and the turns of cord round the neck. */
export function fittings() {
  const build = new Assembly()
  const put = (g, m, c) => { build.add(g, m, c); g.dispose() }
  put(new CylinderGeometry(0.094, 0.084, 0.2, 28), new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(0.88, 0, 0), '#b08a5a')
  for (let i = 0; i < 5; i++) {
    put(new TorusGeometry(0.106, 0.009, 8, 40), new Matrix4().makeRotationY(Math.PI / 2).setPosition(0.7 + i * 0.017, 0, 0), i % 2 ? '#a08254' : '#8f7246')
  }
  return build.build()
}

/** How high the water stands at a point, over its level. Calm, with a bow wave. */
export function swell(x, z, bow, half) {
  const wave = Math.sin(x * 31 + z * 9) * 0.0042 + Math.sin(x * 17 - z * 37 + 1.3) * 0.0036 + Math.sin(x * 58 + z * 71) * 0.0014
  // Thrown up at the stem, and falling away down her sides.
  const back = bow - x
  const off = Math.abs(z) - half * Math.min(1, Math.max(0, back) / 0.2)
  const thrown = back > -0.02 ? 0.013 * Math.exp(-Math.abs(off - back * 0.1) * 60) * Math.exp(-back * 3.4) : 0
  return wave + thrown
}

/** The sea: a lump of tinted putty, filling the bottom of the bottle to the glass. */
export function sea(bow, half) {
  const position = []
  const colour = []
  const index = []
  const deep = new Color('#0d3b52')
  const pale = new Color('#3f8b9e')
  const foam = new Color('#eef6f4')
  const c = new Color()
  const from = -0.541
  let to = 0.4
  while (inside(to) > -SEA + 0.004) to += 0.002
  const [nx, nz] = [120, 44]
  const put = (x, y, z) => { position.push(x, y, z); colour.push(c.r, c.g, c.b) }
  for (let i = 0; i <= nx; i++) {
    const x = from + ((to - from) * i) / nx
    const width = Math.sqrt(Math.max(1e-6, inside(x) ** 2 - SEA * SEA))
    for (let j = 0; j <= nz; j++) {
      const z = (j / nz - 0.5) * 2 * width
      // Flat where it meets the glass, or it would come through.
      const y = swell(x, z, bow, half) * Math.min(1, (width - Math.abs(z)) * 40)
      const back = bow - x
      const beside = Math.abs(z) - half
      const wash = back > -0.03
        ? Math.exp(-Math.abs(beside - back * 0.09) * 46) * Math.exp(-back * 1.5) + 0.75 * Math.exp(-Math.max(0, beside) * 90) * (back < 0.86 ? 1 : Math.exp(-(back - 0.86) * 9))
        : 0
      const speck = Math.sin(x * 211 + z * 97) * Math.sin(x * 83 - z * 301)
      c.copy(deep).lerp(pale, Math.min(1, Math.max(0, 0.35 + y * 60)))
        .lerp(foam, Math.min(1, Math.max(0, wash * (0.75 + speck * 0.5) + (y > 0.007 ? 0.3 : 0))))
      put(x, SEA + y, z)
      if (i < nx && j < nz) {
        const a = i * (nz + 1) + j
        index.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1)
      }
    }
  }
  // Under it, down against the glass: clear near the top, dark below.
  const start = position.length / 3
  const [mx, mj] = [60, 24]
  for (let i = 0; i <= mx; i++) {
    const x = from + ((to - from) * i) / mx
    const r = Math.max(-SEA + 0.0005, inside(x))
    const a0 = Math.asin(-SEA / r)
    for (let j = 0; j <= mj; j++) {
      const a = Math.PI + a0 + (j / mj) * (Math.PI - 2 * a0)
      const y = Math.sin(a) * r
      const depth = Math.min(1, Math.max(0, SEA - y) / 0.18)
      c.copy(pale).lerp(deep, depth ** 0.6).multiplyScalar(1.15 + 0.12 * Math.sin(a * 7 + x * 23) * Math.sin(x * 41))
      put(x, y, Math.cos(a) * r)
      if (i < mx && j < mj) {
        const b = start + i * (mj + 1) + j
        index.push(b, b + mj + 1, b + 1, b + 1, b + mj + 1, b + mj + 2)
      }
    }
  }
  // And closed off against the foot.
  const cap = position.length / 3
  c.copy(deep).lerp(pale, 0.35)
  put(from, SEA - 0.05, 0)
  for (let j = 0; j <= mj; j++) put(...position.slice((start + j) * 3, (start + j) * 3 + 3))
  for (let j = 0; j <= mj; j++) index.push(cap, cap + 1 + ((j + 1) % (mj + 1)), cap + 1 + j)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('color', new Float32BufferAttribute(colour, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Two blocks cut to its curve on a base, standing on y = 0. The bottle rests at `REST`. */
export const REST = 0.36
export function cradle() {
  const build = new Assembly()
  const put = (g, m, o) => { build.add(g, m, '#ffffff', grain('x', o, [0.72, 0.68, 0.64])); g.dispose() }
  put(new RoundedBoxGeometry(1.02, 0.045, 0.42, 3, 0.014), new Matrix4().makeTranslation(-0.06, 0.0225, 0), [0.2, 0.3])
  for (const x of [-0.38, 0.26]) {
    const r = 0.302
    const half = 0.2
    const a = Math.asin(half / r)
    const block = new Shape()
    block.moveTo(-half, 0.04).lineTo(half, 0.04).lineTo(half, REST - r * Math.cos(a))
    block.absarc(0, REST, r, -Math.PI / 2 + a, -Math.PI / 2 - a, true)
    const g = new ExtrudeGeometry(block, { depth: 0.07, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 24 })
    put(g.rotateY(Math.PI / 2), new Matrix4().makeTranslation(x - 0.035, 0, 0), [0.6, 0.1])
  }
  return build.build()
}

/**
 * Glass without looking through it twice. What makes a bottle look like glass
 * is that it goes solid at its edges and carries the lights of the room on its
 * shoulder, and both follow from which way its surface faces.
 */
export function glass() {
  return new ShaderMaterial({
    uniforms: { uLit: { value: 0 }, uNear: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec4 view = modelViewMatrix * vec4( position, 1.0 );
        vN = normalMatrix * normal; vV = - view.xyz; vP = position;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uLit; uniform float uNear;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      // Something bright in the room, seen in the glass, soft at its edges.
      float pane( vec3 r, vec3 at, vec2 size ) {
        if ( dot( r, at ) <= 0.0 ) return 0.0;
        vec3 x = normalize( cross( vec3( 0.0, 1.0, 0.0 ), at ) );
        vec3 y = cross( at, x );
        vec2 q = abs( vec2( dot( r, x ), dot( r, y ) ) / dot( r, at ) ) / size;
        return smoothstep( 1.0, 0.45, q.x ) * smoothstep( 1.0, 0.35, q.y );
      }
      void main() {
        vec3 v = normalize( vV );
        vec3 n = normalize( vN );
        float back = gl_FrontFacing ? 0.0 : 1.0;
        if ( back > 0.5 ) n = - n;
        float edge = 1.0 - abs( dot( n, v ) );
        float f = 0.03 + 0.5 * pow( edge, 4.5 );
        vec3 r = reflect( - v, n );
        float light = mix( 0.05, 1.0, max( uLit, uNear ) );
        vec3 seen = mix( vec3( 0.16, 0.12, 0.08 ), vec3( 0.5, 0.42, 0.32 ), smoothstep( -0.4, 0.9, r.y ) ) * light;
        seen += vec3( 1.0, 0.86, 0.66 ) * pane( r, normalize( vec3( -0.55, 0.75, 0.62 ) ), vec2( 0.5, 0.17 ) ) * 6.0 * light;
        seen += vec3( 0.7, 0.8, 1.0 ) * pane( r, normalize( vec3( 0.9, 0.35, 0.5 ) ), vec2( 0.14, 0.4 ) ) * 3.0 * ( 0.25 + 0.75 * light );
        // Thick at the foot and where it closes to the neck, and greenish there.
        float thick = pow( edge, 3.2 );
        vec3 tint = vec3( 0.32, 0.46, 0.38 ) * light;
        float a = ( 0.025 + 0.42 * thick ) * mix( 1.0, 0.45, back );
        gl_FragColor = vec4( tint * a * 0.55 + seen * f * mix( 1.0, 0.35, back ), a );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: DoubleSide,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  })
}
