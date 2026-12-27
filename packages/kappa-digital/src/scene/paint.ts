import * as THREE from 'three'
import { BEND, shared } from './world-shader'

/**
 * The one paint everything built in code wears: pastel plaster, violet in the
 * shade, with a line of light along its edges.
 *
 * `aTrait` is four things about a face: how much it shines by itself, how bright
 * its edges are, how much it sways in the wind, and its finish - 0 is paint, 1
 * is glass, which is every second pixel left out, 2 is nothing but its edges.
 */
export function paint(ghost?: { value: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...shared, uGhost: ghost ?? { value: 0 } },
    vertexShader: /* glsl */ `
      ${BEND}
      uniform float uTime;
      attribute vec3 aColour;
      attribute vec4 aEdge, aTrait;
      varying vec3 vColour, vNormal2;
      varying vec4 vEdge, vTrait;
      varying float vAway, vDeep, vHigh;
      varying vec2 vScreen;
      void main() {
        vec4 at = vec4(position, 1.0);
        vec3 facing = normal;
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
          facing = mat3(instanceMatrix) * facing;
        #endif
        at = modelMatrix * at;
        vNormal2 = mat3(modelMatrix) * facing;
        float gust = sin(uTime * 1.3 + at.x * 0.5 + at.z * 0.35) + 0.4 * sin(uTime * 2.9 + at.x);
        at.xz += vec2(gust, gust * 0.4) * aTrait.z * 0.07;
        vAway = length(at.xz - uHere.xz);
        vColour = aColour; vEdge = aEdge; vTrait = aTrait;
        vHigh = at.y;
        vec4 seen = viewMatrix * bent(at);
        vDeep = -seen.z;
        gl_Position = projectionMatrix * seen;
        vScreen = gl_Position.xy / gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight, uGhost;
      uniform vec3 uHaze, uShade, uSun;
      uniform vec2 uFar;
      uniform vec4 uMe;
      uniform float uClear;
      varying float vHigh;
      varying vec3 vColour, vNormal2;
      varying vec4 vEdge, vTrait;
      varying float vAway, vDeep;
      varying vec2 vScreen;
      void main() {
        float checker = mod(floor(gl_FragCoord.x * 0.5) + floor(gl_FragCoord.y * 0.5), 2.0);
        // Whatever stands between the eye and the player is seen through, in a circle round them.
        vec2 off = (vScreen - uMe.xy) * vec2(uMe.w, 1.0);
        if (vDeep < uMe.z - 1.1 && length(off) < 0.26 && checker > 0.5) discard;
        if (vHigh > uClear && vDeep < uMe.z - 1.1) discard;
        float d = min(min(vEdge.x, vEdge.z - vEdge.x), min(vEdge.y, vEdge.w - vEdge.y));
        float soft = max(fwidth(d), 0.001);
        float edge = 1.0 - smoothstep(0.022 + soft * 0.5, 0.022 + soft * 1.7, d);
        edge *= clamp(0.07 / soft, 0.25, 1.0);
        if (vTrait.w > 1.5 && edge < 0.35) discard;
        if (vTrait.w > 0.5 && vTrait.w < 1.5 && edge < 0.35 && checker > 0.5) discard;
        if (uGhost > 0.5 && checker > 0.5) discard;
        vec3 n = normalize(vNormal2);
        if (!gl_FrontFacing) n = -n;
        float key = clamp(0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.85, 0.5))), 0.0, 1.0);
        vec3 shade = mix(uShade, vec3(1.0, 0.98, 1.0), smoothstep(0.1, 0.95, key));
        vec3 col = vColour * shade * (1.0 - uNight * 0.42);
        // The sun is always at the back of the picture, and catches whatever faces it.
        col += uSun * pow(clamp(dot(n, normalize(vec3(0.0, 0.35, -1.0))), 0.0, 1.0), 2.0) * 0.28;
        col = mix(col, vColour * 1.04, vTrait.x);
        vec3 light = mix(vColour, vec3(1.0), 0.35) * 1.12;
        col = mix(col, light, edge * vTrait.y);
        if (uGhost > 0.5) col = mix(uGhost > 1.5 ? vec3(1.0, 0.1, 0.35) : vec3(0.1, 1.0, 0.9), col, 0.35) * (1.0 + 0.25 * sin(uTime * 7.0));
        col = mix(col, uHaze, smoothstep(uFar.x, uFar.y, vAway) * 0.7);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
}
