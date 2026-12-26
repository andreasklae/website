// A leaf: how it bends, and how it takes the light.
//
// Leaves used to be skinned meshes, each with a chain of twenty-seven bones
// updated on the processor and uploaded to the card every frame, for every leaf
// of every album. The bend is now four numbers and a few lines in the vertex
// shader, and one geometry serves every leaf there is.

import { BoxGeometry, Color, MeshDistanceMaterial, MeshStandardMaterial, Vector4 } from 'three'
import { inRoom } from './roomLight.js'
import { PAGE_HEIGHT, PAGE_WIDTH } from './dimensions.js'

const f = (n) => Number(n).toFixed(5)
const PAPER = new Color('#efeae0')

/** One leaf, a unit thick, hinged on x = 0. Groups: 0 front, 1 back, 2 edges. */
export const leafGeometry = (() => {
  const g = new BoxGeometry(PAGE_WIDTH, PAGE_HEIGHT, 1, 28, 6, 1)
  g.translate(PAGE_WIDTH / 2, 0, 0)
  const [px, nx, py, ny, pz, nz] = g.groups
  const edges = px.count + nx.count + py.count + ny.count
  g.clearGroups()
  g.addGroup(pz.start, pz.count, 0)
  g.addGroup(nz.start, nz.count, 1)
  g.addGroup(px.start, edges, 2)
  return g
})()

/** Shared by the three materials of one leaf, and by its shadow. */
export const leafUniforms = () => ({
  uTurn: { value: 0 },
  uLead: { value: 0 },
  uFan: { value: 0 },
  uThick: { value: 0.01 },
  /** 0 when nothing in the book is moving. The only time a photograph is lit. */
  uMotion: { value: 0 },
  /** 0 shut, 1 open: how deep the gutter is. */
  uOpen: { value: 0 },
})

// The same curve as tangentAt() in lib/bookShape.js.
const BEND = /* glsl */ `
  uniform float uTurn, uLead, uFan, uThick;
  float leafAngle( float s, float v ) {
    // One corner leads the other a little: a page is picked up by its corner.
    float lead = uLead * ( 1.0 + 0.5 * v );
    float e = clamp( uTurn * ( 1.0 + lead ) - lead * ( 1.0 - s ), 0.0, 1.0 );
    return uFan + ( 3.14159265 - 2.0 * uFan ) * e * e * ( 3.0 - 2.0 * e );
  }
  vec3 leafBend( vec3 p, out vec3 along, out vec3 out_ ) {
    float s = p.x / ${f(PAGE_WIDTH)};
    float v = p.y / ${f(PAGE_HEIGHT)};
    vec2 at = vec2( 0.0 );
    for ( int i = 0; i < 10; i ++ ) {
      float a = leafAngle( s * ( float( i ) + 0.5 ) / 10.0, v );
      at += vec2( cos( a ), sin( a ) );
    }
    at *= p.x / 10.0;
    float a = leafAngle( s, v );
    along = vec3( cos( a ), 0.0, sin( a ) );
    out_ = vec3( - sin( a ), 0.0, cos( a ) );
    return vec3( at.x, p.y, at.y ) + out_ * p.z * uThick;
  }
`

const bendInto = (shader, uniforms) => {
  Object.assign(shader.uniforms, uniforms)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${BEND}\nvarying vec2 vPageUv;`)
    .replace('#include <beginnormal_vertex>', /* glsl */ `#include <beginnormal_vertex>
      { vec3 T, N; leafBend( position, T, N ); objectNormal = normalize( T * normal.x + vec3( 0.0, normal.y, 0.0 ) + N * normal.z ); }`)
    .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
      { vec3 T, N; transformed = leafBend( position, T, N ); vPageUv = uv; }`)
}

/** So a turning leaf throws the shadow of a turning leaf. */
export function leafShadow(uniforms) {
  const m = new MeshDistanceMaterial()
  m.onBeforeCompile = (shader) => bendInto(shader, uniforms)
  m.customProgramCacheKey = () => 'leaf-shadow'
  return m
}

/**
 * A printed face.
 *
 * Paper is lit: it falls away toward the gutter, dims as it turns from the
 * lamp, and carries the shadow of the page passing over it. A PHOTOGRAPH lying
 * still is not: it is the image file exactly, whatever the room is doing, and
 * only while its page is moving does the light touch it. `uPrint` says where
 * on the face the photographs are.
 *
 * It skips tone mapping, so what comes out is what was painted.
 *
 * `bends` is false for the paper pasted inside a board, which does not.
 */
export function pageMaterial(uniforms, { hingeLeft, bends = true }) {
  const own = {
    uHingeLeft: { value: hingeLeft ? 1 : 0 },
    uPrint: { value: [new Vector4(2, 2, 2, 2), new Vector4(2, 2, 2, 2)] },
  }
  const material = new MeshStandardMaterial({ color: PAPER, roughness: 0.6, metalness: 0, toneMapped: false })
  material.userData.print = own.uPrint
  return inRoom(material, {
    key: bends ? 'page-bends' : 'page-flat',
    apply(shader) {
      if (bends) bendInto(shader, uniforms)
      else {
        Object.assign(shader.uniforms, uniforms)
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vPageUv;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPageUv = uv;')
      }
      Object.assign(shader.uniforms, own)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `#include <common>
          uniform vec4 uPrint[2];
          uniform float uMotion, uHingeLeft, uOpen, uLamp;
          varying vec2 vPageUv;
          float onPrint( vec4 r ) {
            vec2 lo = smoothstep( r.xy - 0.006, r.xy + 0.002, vPageUv );
            vec2 hi = 1.0 - smoothstep( r.zw - 0.002, r.zw + 0.006, vPageUv );
            return lo.x * lo.y * hi.x * hi.y;
          }
        `)
        .replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
          vec3 ink = diffuseColor.rgb;
          diffuseColor.rgb = vec3( 0.8 );
        `)
        .replace('#include <opaque_fragment>', /* glsl */ `
          // How a white card would look here, against the same card in the
          // middle of the spread — compressed, since an eye adapts across a
          // page far more than a sensor does.
          float level = dot( totalDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) );
          float shade = clamp( pow( level / max( uLamp, 0.05 ) / 0.62, 0.42 ), 0.0, 1.0 );
          vec3 warm = mix( vec3( 1.0 ), totalDiffuse / max( level, 1e-4 ), 0.3 );

          float print = max( onPrint( uPrint[ 0 ] ), onPrint( uPrint[ 1 ] ) );
          float still = 1.0 - uMotion;
          float lit = mix( 0.55 * ( 1.0 - print ), 1.0, uMotion );

          float hinge = ( uHingeLeft > 0.5 ? vPageUv.x : 1.0 - vPageUv.x ) * ${f(PAGE_WIDTH)};
          float gutter = 1.0 - uOpen * ( 0.55 * exp( - hinge / 0.016 ) + 0.2 * exp( - hinge / 0.055 ) );

          outgoingLight = ink * mix( vec3( 1.0 ), mix( warm, vec3( 1.0 ), print * 0.65 ) * shade, lit ) * gutter * max( uLamp, 0.03 );
          outgoingLight += totalSpecular * uMotion * 0.2;
          #include <opaque_fragment>
        `)
    },
  })
}

/**
 * The cut edges of the leaves, seen from the side: one fine line per sheet,
 * worked out from depth rather than painted, and fading to its own average
 * before the lines get close enough together to shimmer.
 */
export function edgeMaterial(uniforms, { sheets, bends = false }) {
  const own = { uSheets: { value: sheets } }
  const material = new MeshStandardMaterial({ color: new Color('#ded5c2'), roughness: 0.92, metalness: 0 })
  material.userData.sheets = own.uSheets
  return inRoom(material, {
    key: bends ? 'edge-bends' : 'edge',
    apply(shader) {
      if (bends) bendInto(shader, uniforms)
      Object.assign(shader.uniforms, own)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vThrough;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvThrough = position.z + 0.5;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSheets;\nvarying float vThrough;')
        .replace('#include <map_fragment>', /* glsl */ `
          float sheet = vThrough * uSheets;
          float wide = fwidth( sheet );
          float n = fract( sin( floor( sheet ) * 78.233 ) * 43758.5453 );
          float line = mix( 0.62, 1.0, 1.0 - pow( abs( fract( sheet ) * 2.0 - 1.0 ), 5.0 ) ) * ( 0.86 + 0.2 * n );
          diffuseColor.rgb *= mix( line, 0.86, smoothstep( 0.35, 1.1, wide ) );
        `)
    },
  })
}
