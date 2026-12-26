// The sea in the bottle: how it moves, and what it looks like.
//
// The height of the water is one sum of sharp-crested waves, written twice:
// here for whatever floats on it, and in the shader for the water itself. Both
// are made from the same numbers, so she rides the sea you see.

import { Color, MeshStandardMaterial, Vector2 } from 'three'
import { inRoom } from '../../photography/album3d/lib/roomLight.js'

/** The sea's level, below the middle of the bottle. */
export const SEA = -0.115

/** The longest wave is a quarter of her length. Each after it is shorter and lower. */
const FIRST = 25
const SHORTER = 1.32
const LOWER = 0.8
/** How fast they travel: long ones faster, as at sea. */
const SPEED = 0.74
const DRAG = 0.36 / FIRST
/** From trough to crest, about. */
const HEIGHT = 0.052
/** The middle of exp(sin x - 1), so that the sea keeps its level. */
const MEAN = 0.4658
/** Coming at her from ahead, and a little from everywhere. */
const heading = (i) => Math.PI + Math.sin(i * 2.4 + 0.6) * (0.55 + i * 0.09)

/** How far the water stands over its level at a point, at a time. `tilt` is how it slops. */
export function swell(x, z, time, tilt = [0, 0], octaves = 7) {
  let [px, pz, k, weight, sum, whole] = [x, z, FIRST, 1, 0, 0]
  for (let i = 0; i < octaves; i++) {
    const a = heading(i)
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    const phase = (px * dx + pz * dz) * k - time * Math.sqrt(k) * SPEED + i * 1.7
    const w = Math.exp(Math.sin(phase) - 1)
    const pull = w * Math.cos(phase) * weight * DRAG
    px -= dx * pull
    pz -= dz * pull
    sum += w * weight
    whole += weight
    weight *= LOWER
    k *= SHORTER
  }
  return (sum / whole - MEAN) * HEIGHT + tilt[0] * z + tilt[1] * x
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/**
 * How she lies on it: `heave` up and down, `pitch` with the bow up, `roll`. What
 * is shorter than she is passes under her, so only the longer waves count.
 */
export function riding(time, tilt) {
  const at = (x, z) => swell(x, z, time, tilt, 4)
  const [bow, stern, port, starboard] = [at(0.27, 0), at(-0.33, 0), at(-0.03, -0.09), at(-0.03, 0.09)]
  return {
    heave: clamp((bow + stern + port + starboard) / 4, -0.012, 0.012),
    pitch: clamp(((bow - stern) / 0.6) * 1.15, -0.06, 0.06),
    roll: clamp((-(starboard - port) / 0.18) * 0.75, -0.16, 0.16),
  }
}

const n = (v) => Number(v).toFixed(6)

const WAVES = /* glsl */ `
  uniform float uTime;
  uniform vec2 uTilt;
  float seaSwell( vec2 at, int octaves ) {
    vec2 p = at;
    float k = ${n(FIRST)}, weight = 1.0, sum = 0.0, whole = 0.0;
    for ( int i = 0; i < octaves; i ++ ) {
      float f = float( i );
      float a = ${n(Math.PI)} + sin( f * 2.4 + 0.6 ) * ( 0.55 + f * 0.09 );
      vec2 d = vec2( cos( a ), sin( a ) );
      float phase = dot( p, d ) * k - uTime * sqrt( k ) * ${n(SPEED)} + f * 1.7;
      float w = exp( sin( phase ) - 1.0 );
      p -= d * w * cos( phase ) * weight * ${n(DRAG)};
      sum += w * weight; whole += weight;
      weight *= ${n(LOWER)}; k *= ${n(SHORTER)};
    }
    return ( sum / whole - ${n(MEAN)} ) * ${n(HEIGHT)} + dot( uTilt, at.yx );
  }
`

/**
 * Where each corner of the water is now. `aSea` says what it is part of: how far
 * out the glass is there, where across it lies, and whether it is the surface
 * (0), the side against the glass (1) or the end (2). The same sums as in
 * `sea()` in bottle.js, which lays them out at rest.
 */
const PLACE = /* glsl */ `
  attribute vec4 aSea;
  varying vec3 vSea;
  varying float vPart;
  float seaTop( float x, float z, float r ) { return clamp( ${n(SEA)} + seaSwell( vec2( x, z ), 7 ), - r, 0.0 ); }
  vec3 seaPlace( float x, out vec2 at ) {
    float r = aSea.x;
    float w = sqrt( max( r * r - ${n(SEA * SEA)}, 0.0 ) );
    at = vec2( x, aSea.y * w );
    if ( aSea.w > 0.5 && aSea.w < 1.5 ) {
      float from = ${n(Math.PI)} - asin( seaTop( x, - w, r ) / r );
      float to = ${n(Math.PI * 2)} + asin( seaTop( x, w, r ) / r );
      float a = mix( from, to, aSea.y );
      return vec3( x, sin( a ) * r, cos( a ) * r );
    }
    float y = seaTop( x, at.y, r );
    float z = aSea.y * sqrt( max( r * r - y * y, 0.0 ) );
    return vec3( x, mix( y, - sqrt( max( r * r - z * z, 0.0 ) ), aSea.z ), z );
  }
`

const LOOK = /* glsl */ `
  uniform mat3 normalMatrix;
  uniform vec2 uHull;
  varying vec3 vSea;
  varying float vPart;
  float seaFoam;
  float seaHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
  float seaNoise( vec2 p ) {
    vec2 i = floor( p ), f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( seaHash( i ), seaHash( i + vec2( 1, 0 ) ), f.x ), mix( seaHash( i + vec2( 0, 1 ) ), seaHash( i + vec2( 1, 1 ) ), f.x ), f.y );
  }
  float seaLace( vec2 p ) {
    return seaNoise( p ) * 0.5 + seaNoise( p * 2.3 + 7.1 ) * 0.3 + seaNoise( p * 5.1 + 3.7 ) * 0.2;
  }
`

/** What colour the water is: deep and dark, green where a crest is thin, white where it breaks. */
const COLOUR = /* glsl */ `
  #include <color_fragment>
  {
    vec3 deep = vec3( 0.004, 0.026, 0.052 );
    vec3 body = vec3( 0.007, 0.075, 0.120 );
    vec3 thin = vec3( 0.040, 0.260, 0.285 );
    // Everything drifts astern: she is under way.
    vec2 drift = vec2( vSea.x + uTime * 0.075, vSea.z );
    if ( vPart < 0.5 ) {
      float high = seaSwell( vSea.xz, 9 ) - dot( uTilt, vSea.zx );
      float lace = seaLace( drift * vec2( 34.0, 46.0 ) );
      diffuseColor.rgb = mix( mix( deep, body, smoothstep( -0.014, 0.004, high ) ), thin, smoothstep( 0.002, 0.018, high ) * 0.75 );
      float crest = smoothstep( 0.0075, 0.0165, high + ( lace - 0.5 ) * 0.012 );
      // Along her side, thrown out at the bow and trailing off behind.
      float back = uHull.x - vSea.x;
      float half_ = uHull.y * sin( 1.5708 * pow( clamp( back / 0.314, 0.0, 1.0 ), 0.95 ) );
      float beside = abs( vSea.z ) - half_;
      float aft = smoothstep( 0.80, 0.98, back );
      float wash = exp( - max( beside, 0.0 ) * 75.0 ) * smoothstep( -0.03, 0.01, back );
      float bow = exp( - abs( beside - back * 0.13 ) * 60.0 ) * exp( - back * 2.6 ) * smoothstep( -0.02, 0.02, back );
      float wake = aft * smoothstep( 0.09, 0.03, abs( vSea.z ) );
      float ragged = smoothstep( 0.62, 0.30, lace );
      float hull = ( wash * 0.85 + bow * 1.2 + wake * 0.8 );
      seaFoam = clamp( max( crest * smoothstep( 0.38, 0.62, lace ), hull * ( 0.45 + ragged ) - 0.18 ), 0.0, 1.0 );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.86, 0.93, 0.94 ), seaFoam );
    } else {
      // From the side, through the glass: light comes down from the surface in shafts.
      seaFoam = 0.0;
      float down = clamp( ( ${n(SEA)} - vSea.y ) / 0.17, 0.0, 1.0 );
      float shafts = seaNoise( vec2( ( vSea.x + vSea.y * 0.35 ) * 30.0 + uTime * 0.5, uTime * 0.35 ) );
      shafts = shafts * shafts * exp( - down * 2.2 );
      diffuseColor.rgb = mix( mix( thin * 0.55, body, smoothstep( 0.0, 0.3, down ) ), deep, smoothstep( 0.15, 0.85, down ) );
      diffuseColor.rgb += thin * shafts * 0.5;
    }
  }
`

const ROUGH = /* glsl */ `
  #include <roughnessmap_fragment>
  // The side lies against the glass, which does the shining.
  roughnessFactor = vPart > 0.5 ? 0.6 : mix( roughnessFactor, 0.85, seaFoam );
`

/** Which way the water faces at each pixel, down to ripples far finer than its mesh. */
const FACING = /* glsl */ `
  #include <normal_fragment_maps>
  if ( vPart < 0.5 ) {
    // No finer than can be seen, or it glitters from across the room.
    float e = clamp( max( length( dFdx( vSea.xz ) ), length( dFdy( vSea.xz ) ) ) * 1.3, 0.0012, 0.02 );
    float h = seaSwell( vSea.xz, 15 );
    vec3 up = vec3( h - seaSwell( vSea.xz + vec2( e, 0.0 ), 15 ), e, h - seaSwell( vSea.xz + vec2( 0.0, e ), 15 ) );
    normal = normalize( normalMatrix * normalize( up ) );
  }
`

/** `bow` is where her stem meets the water, `half` half her breadth there. */
export function seaMaterial(bow, half, envMap) {
  const uniforms = { uTime: { value: 0 }, uTilt: { value: new Vector2() }, uHull: { value: new Vector2(bow, half) } }
  const material = inRoom(new MeshStandardMaterial({ color: new Color('#ffffff'), roughness: 0.09, envMap }), {
    key: 'sea',
    apply(shader) {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${WAVES}${PLACE}`)
        .replace('#include <beginnormal_vertex>', /* glsl */ `
          vec2 seaAt; vec3 seaIs = seaPlace( position.x, seaAt );
          vPart = aSea.w;
          vSea = aSea.w < 0.5 ? vec3( seaAt.x, seaIs.y, seaAt.y ) : seaIs;
          vec3 objectNormal = aSea.w < 0.5 ? vec3( 0.0, 1.0, 0.0 ) : aSea.w < 1.5 ? vec3( 0.0, seaIs.yz / aSea.x ) : vec3( -1.0, 0.0, 0.0 );`)
        .replace('#include <begin_vertex>', 'vec3 transformed = seaIs;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${WAVES}${LOOK}`)
        .replace('#include <color_fragment>', COLOUR)
        .replace('#include <roughnessmap_fragment>', ROUGH)
        .replace('#include <normal_fragment_maps>', FACING)
    },
  })
  return { material, uniforms }
}
