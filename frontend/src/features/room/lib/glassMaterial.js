// The computer's glass: the desktop, a hole where the page shows through, and
// what a tube does to both.
//
// The canvas is composited over the page, so "drawing the page" means leaving
// nothing there, and a darker line over it means a little black. The tube stands
// still. A flicker would look the part and would mean redrawing the whole room
// for as long as anyone was in it.

import { ShaderMaterial, NoBlending, Vector2, Vector4 } from 'three'
import { SCREEN } from './screen.js'

export function glassMaterial(map) {
  return new ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      /** The window: left, bottom, right, top, in the glass's own units. */
      uWindow: { value: new Vector4() },
      uHalf: { value: new Vector2(SCREEN.w / 2, SCREEN.h / 2) },
      uRadius: { value: SCREEN.radius },
      /** 0 when it is the visitor's own screen, 1 when it is the computer's. */
      uTube: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      varying vec2 vUv;
      varying vec3 vView;
      void main() {
        vP = position.xy;
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4( position, 1.0 );
        // Toward the eye, in the glass's own space.
        vView = -( mv.xyz * mat3( modelViewMatrix ) );
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec4 uWindow;
      uniform vec2 uHalf;
      uniform float uRadius, uTube;
      varying vec2 vP;
      varying vec2 vUv;
      varying vec3 vView;

      void main() {
        vec2 px = max( fwidth( vP ), vec2( 1e-6 ) );
        // How far inside the window, in pixels. All the way in at its edge, so
        // that nothing of the frame shows when it is the size of the viewport.
        vec2 e = min( vP - uWindow.xy, uWindow.zw - vP ) / px;
        float page = clamp( min( e.x, e.y ) + 1.0, 0.0, 1.0 );

        // Scan lines, while there are pixels enough to draw them with.
        float n = vP.y / uHalf.y * 150.0;
        float fine = 1.0 - smoothstep( 0.22, 0.5, fwidth( n ) );
        float line = ( 0.5 + 0.5 * cos( n * 6.2831853 ) ) * fine;
        float shade = 0.05 + line * 0.17 + ( 1.0 - fine ) * 0.085;

        // It falls off toward the edges, and into the corners.
        vec2 q = vP / uHalf;
        float edge = dot( q * q, q * q );
        shade += edge * 0.2;
        shade = mix( 0.0, min( shade, 0.9 ), uTube );

        // The room in the glass: it bulges, so the reflection bends.
        vec3 v = normalize( vView );
        vec3 nrm = normalize( vec3( q * vec2( 0.3, 0.24 ), 1.0 ) );
        vec3 r = reflect( -v, nrm );
        float sky = smoothstep( 0.05, 0.6, r.y ) * smoothstep( 0.75, -0.1, r.x );
        float fres = 0.03 + 0.4 * pow( 1.0 - max( dot( v, nrm ), 0.0 ), 4.0 );
        vec3 shine = vec3( 0.62, 0.72, 0.9 ) * ( sky * 0.055 + fres * 0.22 ) * uTube;

        vec3 desk = texture2D( uMap, vUv ).rgb;
        desk = pow( desk, vec3( 1.0 / 2.2 ) );
        vec3 colour = mix( desk * ( 1.0 - shade ), vec3( 0.0 ), page ) + shine;
        float alpha = mix( 1.0, shade, page );

        // The tube's rounded corners.
        vec2 c = abs( vP ) - uHalf + uRadius;
        float out_ = length( max( c, 0.0 ) ) - uRadius;
        float inside = 1.0 - smoothstep( -px.x, px.x, out_ );
        colour *= inside;
        alpha = mix( 1.0, alpha, inside );

        gl_FragColor = vec4( colour, alpha );
      }`,
    blending: NoBlending,
    toneMapped: false,
  })
}
