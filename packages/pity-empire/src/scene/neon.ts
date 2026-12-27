import * as THREE from 'three'

/** Seconds, and the haze at the horizon: one of each, shared by every material. */
export const time = { value: 0 }
export const haze = { colour: { value: new THREE.Color('#3a0f5c') }, near: { value: 34 }, far: { value: 95 } }

/**
 * The one material everything solid is made of: dark glass with a tube of light
 * along each edge, in the piece's own colour or in its owner's.
 *
 * `iState` is four things about one instance: how much of it has been built,
 * how hard it was just hit, whether it is only a plan (1 fits, 2 does not) and
 * a number of its own, so that no two towers have the same lights on.
 */
export function neonMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time, uHaze: haze.colour, uNear: haze.near, uFar: haze.far },
    vertexShader: /* glsl */ `
      attribute vec3 aColour;
      attribute vec4 aEdge;
      attribute vec3 aTrait;
      attribute vec3 iTint;
      attribute vec4 iState;
      varying vec3 vColour, vNormal2;
      varying vec4 vEdge, vState;
      varying vec3 vTrait;
      varying float vHigh, vFar;
      void main() {
        vColour = mix(aColour, iTint, aTrait.x);
        vEdge = aEdge;
        vTrait = aTrait;
        vState = iState;
        vHigh = position.y;
        vNormal2 = normalize(mat3(instanceMatrix) * normal);
        vec4 seen = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vFar = -seen.z;
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNear, uFar;
      uniform vec3 uHaze;
      varying vec3 vColour, vNormal2;
      varying vec4 vEdge, vState;
      varying vec3 vTrait;
      varying float vHigh, vFar;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 colour = vColour;
        float plan = vState.z;
        if (plan > 0.5) {
          if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5) discard;
          colour = plan > 1.5 ? vec3(1.0, 0.12, 0.25) : mix(colour, vec3(0.3, 1.0, 0.75), 0.6);
        }
        // Going up: nothing above the line, and the line is hot.
        float line = vState.x * 5.2;
        if (vState.x < 0.999 && vHigh > line) discard;
        float d = min(min(vEdge.x, vEdge.z - vEdge.x), min(vEdge.y, vEdge.w - vEdge.y));
        float soft = max(fwidth(d), 0.002);
        float wide = 0.028 + soft * 0.6;
        float edge = 1.0 - smoothstep(wide, wide + soft * 1.3, d);
        // From far away an edge is thinner than a pixel; it fades instead of crawling.
        edge *= clamp(0.09 / soft, 0.35, 1.0);
        float lit = 0.55 + 0.45 * dot(vNormal2, normalize(vec3(-0.35, 0.8, 0.45)));
        vec3 glass = mix(vec3(0.045, 0.02, 0.13), colour, 0.16) * lit * (0.75 + 0.5 * clamp(vHigh * 0.4, 0.0, 1.0));
        vec3 col = glass + colour * edge * 0.95;
        col = mix(col, colour * (0.62 + 0.38 * lit), vTrait.y);
        if (vTrait.z > 0.5) {
          vec2 grid = vec2(vEdge.x, vEdge.y) * vec2(4.6, 3.6);
          vec2 pane = fract(grid);
          float open = step(0.24, pane.x) * step(pane.x, 0.78) * step(0.28, pane.y) * step(pane.y, 0.76) * step(0.06, d);
          float on = step(0.52, hash(floor(grid) + floor(vState.w * 71.0) + floor(vNormal2.xz * 3.0)));
          col += open * on * mix(vec3(1.0, 0.72, 0.4), colour, 0.35) * 0.62;
        }
        if (vState.x < 0.999) col += vec3(1.0, 0.75, 0.35) * smoothstep(0.22, 0.0, line - vHigh) * 1.2;
        col = mix(col, vec3(1.0, 0.85, 0.9), clamp(vState.y, 0.0, 1.0) * 0.75);
        if (plan > 0.5) col += colour * 0.25 * (0.6 + 0.4 * sin(uTime * 6.0));
        col = mix(col, uHaze, smoothstep(uNear, uFar, vFar) * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
}
