import * as THREE from 'three'
import { dawn, now, time } from './palette'

/**
 * The one material everything standing is made of.
 *
 * Two things in it. Glass, dark with a tube of light along every edge; and
 * marble, pale with veins, lit pink from the sun's side and cyan from the
 * other. As the sun comes up the glass fills with light and the tubes fade.
 *
 * `iState` is four things about one copy: how much of it has been built, how
 * hard it was just hit, what it is (1 a plan that fits, 2 one that does not,
 * 3 switched off) and a number of its own, so no two look quite alike.
 */
export function glassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time, uDawn: dawn, uHaze: now.haze, uSun: now.sun },
    vertexShader: /* glsl */ `
      attribute vec3 aColour;
      attribute vec4 aEdge;
      attribute vec4 aTrait;
      attribute vec3 iTint;
      attribute vec4 iState;
      uniform float uTime;
      varying vec3 vColour, vFacing, vPlace;
      varying vec4 vEdge, vState, vTrait;
      varying float vHigh, vFar;
      void main() {
        vColour = mix(aColour, iTint, aTrait.x);
        vEdge = aEdge;
        vTrait = aTrait;
        vState = iState;
        vHigh = position.y;
        vPlace = position;
        vFacing = normalize(mat3(instanceMatrix) * normal);
        vec4 put = instanceMatrix * vec4(position, 1.0);
        // Switched off: the picture slips sideways, in bands.
        if (iState.z > 2.5) put.x += step(0.6, fract(sin(floor(position.y * 7.0 + uTime * 11.0) * 12.9) * 437.5)) * 0.12;
        vec4 seen = modelViewMatrix * put;
        vFar = -seen.z;
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uDawn;
      uniform vec3 uHaze, uSun;
      varying vec3 vColour, vFacing, vPlace;
      varying vec4 vEdge, vState, vTrait;
      varying float vHigh, vFar;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float soft(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y);
        float b = mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y);
        return mix(a, b, f.z);
      }
      void main() {
        vec3 colour = vColour;
        float what = vState.z;
        bool plan = what > 0.5 && what < 2.5;
        if (plan) {
          if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5) discard;
          colour = what > 1.5 ? vec3(1.0, 0.12, 0.25) : mix(colour, vec3(0.3, 1.0, 0.75), 0.4);
        }
        // Going up: nothing above the line, and the line is hot.
        float line = vState.x * 2.6;
        if (vState.x < 0.999 && vHigh > line) discard;

        float d = min(min(vEdge.x, vEdge.z - vEdge.x), min(vEdge.y, vEdge.w - vEdge.y));
        float fine = max(fwidth(d), 0.002);
        float wide = 0.014 + fine * 0.6;
        float edge = (1.0 - smoothstep(wide, wide + fine * 1.3, d)) * clamp(0.06 / fine, 0.3, 1.0);
        float up = vFacing.y * 0.5 + 0.5;
        float sunward = max(0.0, dot(vFacing, normalize(vec3(0.55, 0.35, -0.6))));
        float away = max(0.0, dot(vFacing, normalize(vec3(-0.6, 0.3, 0.55))));

        vec3 body = mix(vec3(0.05, 0.022, 0.15), colour, 0.24 + 0.4 * uDawn);
        vec3 glass = body * (0.42 + 0.5 * up + 0.5 * away) + uSun * sunward * (0.05 + 0.16 * uDawn);
        vec3 col = glass + colour * edge * mix(0.95, 0.5, uDawn);

        if (vTrait.w > 0.01) {
          float n = soft(vPlace * 5.0 + vState.w * 9.0) + 0.5 * soft(vPlace * 11.0);
          float vein = smoothstep(0.09, 0.0, abs(n - 0.78));
          vec3 stone = mix(colour, vec3(0.42, 0.3, 0.62), vein * 0.55);
          stone *= 0.2 + 0.16 * uDawn + 0.3 * up;
          stone += colour * (vec3(1.0, 0.32, 0.62) * sunward * 0.42 + vec3(0.16, 0.7, 1.0) * away * 0.3) * mix(1.0, 0.75, uDawn);
          stone += colour * edge * 0.1;
          col = mix(col, stone, vTrait.w);
        }
        col = mix(col, colour * (0.72 + 0.28 * up), vTrait.y);
        if (vTrait.z > 0.5) {
          vec2 grid = vEdge.xy * vec2(7.0, 6.0);
          vec2 pane = fract(grid);
          float open = step(0.22, pane.x) * step(pane.x, 0.8) * step(0.28, pane.y) * step(pane.y, 0.78) * step(0.03, d);
          float on = step(0.4, hash(floor(grid) + floor(vState.w * 71.0) + floor(vFacing.xz * 3.0)));
          col += open * on * mix(vec3(1.0, 0.75, 0.45), colour, 0.4) * 0.6;
        }
        if (vState.x < 0.999) col += vec3(1.0, 0.6, 0.85) * smoothstep(0.14, 0.0, line - vHigh) * 1.2;
        if (what > 2.5) col = vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(0.55, 0.5, 0.75) * (0.6 + 0.4 * step(0.5, fract(vHigh * 9.0 - uTime * 5.0)));
        col = mix(col, vec3(1.0, 0.88, 0.95), clamp(vState.y, 0.0, 1.0) * 0.7);
        if (plan) col += colour * 0.3 * (0.6 + 0.4 * sin(uTime * 6.0));
        col = mix(col, uHaze, smoothstep(34.0, 130.0, vFar) * 0.75);
        gl_FragColor = vec4(col, 1.0);
        // Nothing through the lens, which does this at the end; what is needed for ./portraits, which has no lens.
        #include <colorspace_fragment>
      }
    `,
  })
}
