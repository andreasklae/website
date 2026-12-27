// The bottle: its glass, the sea in it, and what it lies on.
//
// It lies along x with its neck to the right. Origin at the middle of its body.

import {
  BufferGeometry, CustomBlending, CylinderGeometry, DoubleSide, ExtrudeGeometry,
  Float32BufferAttribute, LatheGeometry, Matrix4, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Shape, SplineCurve, TorusGeometry, Vector2,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Assembly } from '../../photography/album3d/lib/assemble.js'
import { grain } from '../../photography/album3d/lib/joinery.js'
import { SEA, swell } from './ocean.js'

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

/**
 * The sea, filling the bottom of the bottle out to the glass, as it lies when
 * nothing moves it. `aSea` tells the shader in ocean.js what each corner is part
 * of, and there the same sums are done again for every moment.
 */
export function sea() {
  const position = []
  const normal = []
  const part = []
  const index = []
  const from = -0.541
  // Up into the shoulder, as far as a wave can reach.
  let to = 0.4
  while (inside(to) > 0.094) to += 0.002
  const top = (x, z, r) => Math.min(0, Math.max(-r, SEA + swell(x, z, 0)))
  const grid = (rows, cols, corner) => {
    const start = position.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const { at, facing, is } = corner(i / rows, j / cols)
        position.push(...at); normal.push(...facing); part.push(...is)
        if (i < rows && j < cols) {
          const a = start + i * (cols + 1) + j
          index.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1)
        }
      }
    }
  }
  const half = (r) => Math.sqrt(Math.max(0, r * r - SEA * SEA))
  const across = (r, y) => Math.sqrt(Math.max(0, r * r - y * y))
  grid(150, 56, (a, b) => {
    const x = from + (to - from) * a
    const r = inside(x)
    const u = b * 2 - 1
    const y = top(x, u * half(r), r)
    return { at: [x, y, u * across(r, y)], facing: [0, 1, 0], is: [r, u, 0, 0] }
  })
  // Under it, down against the glass and up the other side.
  grid(150, 28, (a, b) => {
    const x = from + (to - from) * a
    const r = inside(x)
    const s = 1 - b
    const start = Math.PI - Math.asin(top(x, -half(r), r) / r)
    const end = Math.PI * 2 + Math.asin(top(x, half(r), r) / r)
    const t = start + (end - start) * s
    return { at: [x, Math.sin(t) * r, Math.cos(t) * r], facing: [0, Math.sin(t), Math.cos(t)], is: [r, s, 0, 1] }
  })
  // And closed off against the foot.
  grid(1, 40, (a, b) => {
    const r = inside(from)
    const u = b * 2 - 1
    const y = top(from, u * half(r), r)
    const z = u * across(r, y)
    return { at: [from, y + (-across(r, z) - y) * (1 - a), z], facing: [-1, 0, 0], is: [r, u, 1 - a, 2] }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  g.setAttribute('aSea', new Float32BufferAttribute(part, 4))
  g.setIndex(index)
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
