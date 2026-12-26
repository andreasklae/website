// How light behaves in this room.
//
// three's stock lighting is a point that shines equally through its own
// lampshade, throws no penumbra, and fills the back of a bookcase as brightly
// as the front of it. Everything here is about those three things, done in the
// material rather than as extra lights or passes:
//
//   the lamp   shadows that are sharp where an object touches a surface and
//              soften with distance from it, and a dome that actually cuts the
//              light off at its rim.
//   the case   ambient light has to come in through the front of a bay, so
//              the deeper in a point is, the less of it there is.
//   the page   see lib/leafMaterial.js, which is lit by the same room.
//
// It has to be cheap: this runs for every pixel on the screen. So a pixel that
// is plainly lit or plainly in shade is settled by the first six taps, and only
// the soft edges of shadows pay for the rest.
//
// Uniform objects are shared by reference between every material, so one write
// per frame reaches all of them.

import { ShaderChunk, Vector2, Vector3, Vector4 } from 'three'
import { DESK } from '../../../room/lib/desk.js'
import {
  CASE_FRONT_Z, CASE_TOP_Y, CEILING_Y, FLOOR_Y, WALL_Z, shelfBoards,
} from './room.js'

const BOARDS = shelfBoards()

export const roomUniforms = {
  /** Which way is up the lamp's flex. Zero length switches the dome off. */
  uLampAxis: { value: new Vector3(0, 1, 0) },
  /** Where the shade cuts the light off, as cosines from that axis. */
  uLampRim: { value: new Vector2(0.10, 0.36) },
  /** 0 to 1, as lampLevel. */
  uLamp: { value: 0 },
  /** Inside faces of the bookcase, left and right. */
  uCaseX: { value: new Vector2(-1, 1) },
  /** The desk seen from above: left, right, back, front. */
  uDesk: { value: new Vector4(0, 0, 0, 0) },
}

// The same number under a second name: the pages declare theirs themselves.
roomUniforms.uLampLit = roomUniforms.uLamp

const POINT_SHADOW = /* glsl */ `
  uniform vec3 uLampAxis;
  uniform vec2 uLampRim;
  uniform float uLampLit;

  float roomNoise( vec2 p ) {
    return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) );
  }
  vec2 roomDisk( int i, float n, float phi ) {
    float r = sqrt( ( float( i ) + 0.5 ) / n );
    float t = float( i ) * 2.399963229728653 + phi;
    return vec2( cos( t ), sin( t ) ) * r;
  }
  /** Distance from the lamp to whatever it can see in direction d. */
  float roomBlocker( samplerCube map, vec3 d, float n, float f ) {
    float z = textureCube( map, d ).r;
    vec3 a = abs( d );
    return ( n * f / ( f - z * ( f - n ) ) ) / max( a.x, max( a.y, a.z ) );
  }

  // Percentage-closer soft shadows. shadowRadius is the size of the bulb, in
  // scene units, and the penumbra follows from it: nothing is tuned per object.
  float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
    // A lamp that is out throws no shadow, and looking for one is most of what
    // a pixel costs.
    if ( uLampLit <= 0.0 ) return 1.0;
    vec3 toFrag = shadowCoord.xyz;
    float dist = length( toFrag );
    vec3 dir = toFrag / dist;

    // The surface being lit, so each tap is compared with where the surface
    // is in THAT direction. Comparing them all with the centre's distance is
    // what stripes a wall lit at a raking angle.
    vec3 plane = cross( dFdx( toFrag ), dFdy( toFrag ) );
    float pl = length( plane );
    plane = pl > 1e-12 ? plane / pl : dir;
    float planeD = dot( toFrag, plane );

    float dome = 1.0;
    if ( dot( uLampAxis, uLampAxis ) > 0.5 ) {
      float up = dot( dir, uLampAxis );
      // The rim, softened by the size of the bulb. What little gets through
      // the glass above it is what the last term leaves.
      dome = mix( 1.0, 0.075, smoothstep( uLampRim.x, uLampRim.y, up ) );
    }

    vec3 t = normalize( cross( dir, abs( dir.x ) > abs( dir.z ) ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) );
    vec3 b = cross( dir, t );
    float phi = roomNoise( gl_FragCoord.xy ) * 6.2831853;

    float found = 0.0;
    float depth = 0.0;
    float search = shadowRadius * 0.7;
    for ( int i = 0; i < 6; i ++ ) {
      // Two of them stay close in: a contact shadow is thinner than the rest of
      // the search, which would step straight over it.
      vec2 o = i < 2
        ? roomDisk( i, 2.0, phi ) * 2.4 / shadowMapSize.x
        : roomDisk( i - 1, 5.0, phi ) * search;
      vec3 d = normalize( dir + t * o.x + b * o.y );
      float facing = dot( d, plane );
      float here = abs( facing ) > 0.02 ? clamp( planeD / facing, dist * 0.9, dist * 1.12 ) : dist;
      float hit = roomBlocker( shadowMap, d, shadowCameraNear, shadowCameraFar );
      float w = 1.0 - smoothstep( here - shadowBias * 2.5, here - shadowBias * 0.8, hit );
      found += w; depth += hit * w;
    }
    if ( found < 0.01 ) return dome;
    if ( found > 5.99 && dist - depth / found > 0.5 ) return dome * ( 1.0 - shadowIntensity );

    depth /= found;
    float spread = shadowRadius * max( dist - depth, 0.0 ) / ( depth * dist );
    // Near a contact the six taps above disagree about how far off the blocker
    // is, and a radius that jumps from pixel to pixel is what speckles.
    spread = clamp( spread, 2.6 / shadowMapSize.x, search );

    float lit = 0.0;
    for ( int i = 0; i < 16; i ++ ) {
      vec2 o = roomDisk( i, 16.0, phi ) * spread;
      vec3 d = normalize( dir + t * o.x + b * o.y );
      float facing = dot( d, plane );
      float here = abs( facing ) > 0.02 ? clamp( planeD / facing, dist * 0.9, dist * 1.12 ) : dist;
      lit += smoothstep( here - shadowBias * 2.5, here - shadowBias * 0.8, roomBlocker( shadowMap, d, shadowCameraNear, shadowCameraFar ) );
    }
    return dome * mix( 1.0, lit / 16.0, shadowIntensity );
  }
`

// Installed once, by standing in front of three's own BasicShadowMap version
// (which stays, renamed) — that is the one type whose map can be read as plain
// depth, and depth is what finding a blocker needs.
const INSTALLED = '/* album3d room light */'
export function installRoomLight() {
  let chunk = ShaderChunk.shadowmap_pars_fragment
  if (chunk.includes(INSTALLED)) return
  const point = 'float getPointShadow( samplerCube shadowMap'
  if (!chunk.includes(point)) {
    console.warn('[album3d] three has moved its shadow functions; using the stock shadows')
    return
  }
  chunk = chunk.replace(point, `${POINT_SHADOW}\nfloat stockPointShadow( samplerCube shadowMap`)
  ShaderChunk.shadowmap_pars_fragment = INSTALLED + chunk
}
installRoomLight()

const f = (n) => Number(n).toFixed(5)

const OCCLUSION = /* glsl */ `
  uniform vec2 uCaseX;
  uniform vec4 uDesk;
  varying vec3 vRoomPos;

  /** How much of the room a point can see: ambient light, and nothing else. */
  float roomOpen( vec3 p ) {
    float open = 1.0;
    float deep = ${f(CASE_FRONT_Z)} - p.z;
    if ( deep > 0.0 && p.x > uCaseX.x - 0.002 && p.x < uCaseX.y + 0.002 && p.y < ${f(CASE_TOP_Y - 0.08)} ) {
      float lo = ${f(FLOOR_Y)};
      float hi = ${f(CASE_TOP_Y)};
      ${BOARDS.map((y) => `if ( p.y > ${f(y)} ) lo = max( lo, ${f(y)} ); else hi = min( hi, ${f(y)} );`).join('\n      ')}
      float k = deep / ( ( hi - lo ) * 0.5 );
      open = 1.0 / ( 1.0 + k * k * 0.62 );
      // and less again up against the underside of a board, or into a corner
      float side = min( p.x - uCaseX.x, uCaseX.y - p.x );
      open *= 0.62 + 0.38 * ( 1.0 - exp( - max( side, 0.0 ) * 3.2 ) );
      open *= 0.7 + 0.3 * ( 1.0 - exp( - max( hi - p.y, 0.0 ) * 2.6 ) );
    }
    // Under the desk, darker the further in.
    if ( p.y < ${f(DESK.top - 0.01)} && p.x > uDesk.x + 0.01 && p.x < uDesk.y - 0.01 && p.z < uDesk.w && p.z > uDesk.z - 0.2 )
      open *= 1.0 - 0.72 * smoothstep( 0.02, 1.4, uDesk.w - p.z );
    // Where the walls meet the floor and the ceiling, and behind the case.
    open *= 1.0 - 0.45 * exp( - max( p.y - ${f(FLOOR_Y)}, 0.0 ) * 1.1 ) * step( 0.02, p.y - ${f(FLOOR_Y)} );
    open *= 1.0 - 0.4 * exp( - max( ${f(CEILING_Y)} - p.y, 0.0 ) * 0.9 ) * step( 0.02, ${f(CEILING_Y)} - p.y );
    if ( p.z < ${f(CASE_FRONT_Z)} ) {
      float beside = max( uCaseX.x - 0.075 - p.x, p.x - uCaseX.y - 0.075 );
      if ( beside > 0.0 && p.y < ${f(CASE_TOP_Y)} )
        open *= 1.0 - 0.6 * exp( - beside * 1.5 ) * smoothstep( 0.0, 1.0, ( ${f(CASE_FRONT_Z)} - p.z ) / ${f(CASE_FRONT_Z - WALL_Z)} );
    }
    return open;
  }
`

const VERTEX_PARS = 'varying vec3 vRoomPos;'
const VERTEX_POS = 'vRoomPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;'

/** Applies the case's occlusion to ambient and reflected light. */
const AMBIENT = /* glsl */ `
  #include <lights_fragment_maps>
  {
    float seen = roomOpen( vRoomPos );
    irradiance *= seen;
    iblIrradiance *= seen;
    radiance *= mix( seen, 1.0, 0.15 );
    #ifdef USE_CLEARCOAT
      clearcoatRadiance *= mix( seen, 1.0, 0.3 );
    #endif
  }
`

/** Extends a standard or physical material so the room lights it properly. */
export function inRoom(material, extend) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, roomUniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERTEX_POS}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${OCCLUSION}`)
      .replace('#include <lights_fragment_maps>', AMBIENT)
    extend?.apply(shader)
  }
  material.customProgramCacheKey = () => `room:${extend?.key ?? ''}`
  return material
}

