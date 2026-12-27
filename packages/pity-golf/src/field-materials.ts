import * as THREE from 'three'
import { RAIL, SKIRT } from './field-geometry'
import { color, FOG_GLSL, fogUniforms, neonTime, type Colourway } from './palette'

/**
 * How the floor and the walls are painted.
 *
 * The floor is dark carpet lit softly from above, with two sets of lines on
 * it: a faint square grid (the vaporwave floor everybody knows) and brighter
 * contour lines every four centimetres of height, which is what makes a slope
 * readable at a glance - bunched lines are steep, none is flat. The wall's
 * glow bleeds a little way onto the floor, and the cup and any pit have a hot
 * rim. The cup is a hole in this shader, not a mesh on top of it, so it can
 * grow (and walk) when the hole takes pity.
 *
 * The walls are blended light: a white-hot rail fading into the colourway
 * and then into scanlines down the skirt.
 */

const FLOOR_VERTEX = /* glsl */ `
  attribute float aEdge;
  attribute float aPit;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vEdge;
  varying float vPit;
  void main() {
    vEdge = aEdge;
    vPit = aPit;
    vNormal = normal;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const FLOOR_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uEdge;
  uniform vec3 uGrid;
  uniform vec3 uContour;
  uniform vec3 uBase;
  uniform vec3 uTop;
  uniform vec3 uWarm;
  uniform vec2 uCup;
  uniform float uCupR;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vEdge;
  varying float vPit;
  ${FOG_GLSL}

  float lineAt(float value) {
    // Never zero: on dead-flat ground smoothstep(0, 0, x) is NaN, and bloom smears a NaN over the whole frame.
    float w = max(fwidth(value), 1e-4);
    return 1.0 - smoothstep(0.0, w * 1.5, abs(fract(value - 0.5) - 0.5));
  }

  void main() {
    if (vEdge > 0.0 || vPit < 0.0) discard;
    float toCup = distance(vWorld.xz, uCup);
    if (toCup < uCupR) discard;

    float light = 0.55 + 0.45 * clamp(dot(normalize(vNormal), normalize(vec3(0.25, 1.0, 0.35))), 0.0, 1.0);
    vec3 col = mix(uBase, uTop, smoothstep(-0.5, 0.5, vWorld.y)) * light;

    vec2 cell = vWorld.xz * 2.0;
    float grid = max(lineAt(cell.x), lineAt(cell.y));
    col += uGrid * grid * 0.22;

    float contour = lineAt(vWorld.y / 0.04);
    float shimmer = 0.75 + 0.25 * sin(vWorld.y * 40.0 - uTime * 1.5);
    col += uContour * contour * 0.55 * shimmer;

    float inside = -vEdge;
    col += uEdge * (exp(-inside * 16.0) * 0.7 + exp(-inside * 3.0) * 0.06);
    col += uWarm * exp(-vPit * 14.0) * 1.8;

    float lip = toCup - uCupR;
    float beat = 0.8 + 0.2 * sin(uTime * 4.0);
    col += vec3(1.0) * exp(-lip * 40.0) * 0.8 + uEdge * exp(-lip * 5.0) * 0.35 * beat;

    gl_FragColor = vec4(fogged(col, vWorld), 1.0);
  }
`

const WALL_VERTEX = /* glsl */ `
  attribute float aRise;
  varying float vRise;
  varying vec3 vWorld;
  void main() {
    vRise = aRise;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const WALL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uEdge;
  uniform vec3 uGrid;
  uniform float uRailShare;
  varying float vRise;
  varying vec3 vWorld;
  ${FOG_GLSL}
  void main() {
    // 0 at the skirt's foot, 1 at the rail's top; the floor is at 1 - uRailShare.
    float rail = smoothstep(1.0 - uRailShare, 1.0, vRise);
    float lip = exp(-(1.0 - vRise) * 60.0);
    // Cubed by hand: pow(0.0, 3.0) is NaN on some GPUs, and bloom spreads a NaN over the whole frame.
    float down = clamp(vRise / (1.0 - uRailShare), 0.0, 1.0);
    float skirt = down * down * down;
    float scan = 0.6 + 0.4 * step(0.5, fract(vWorld.y * 18.0 + uTime * 0.6));
    vec3 col = uEdge * rail * 0.95 + vec3(1.0) * lip * 0.7 + uGrid * skirt * scan * 0.4;
    col = fogged(col, vWorld);
    // Blended, not added: where the wall is seen edge-on its quads stack up,
    // and summed light there was a white starburst once bloomed.
    float glow = clamp(max(max(col.r, col.g), col.b), 0.0, 1.0);
    gl_FragColor = vec4(min(col, vec3(1.3)), glow);
  }
`

export function floorMaterial(colours: Colourway): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX,
    fragmentShader: FLOOR_FRAGMENT,
    uniforms: {
      uTime: neonTime,
      uEdge: { value: color(colours.edge) },
      uGrid: { value: color(colours.grid) },
      uContour: { value: color(colours.contour) },
      uBase: { value: color(colours.base) },
      uTop: { value: color(colours.top) },
      uWarm: { value: color(colours.warm) },
      uCup: { value: new THREE.Vector2() },
      uCupR: { value: 0.1 },
      ...fogUniforms(),
    },
  })
}

export function wallMaterial(colours: Colourway): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WALL_VERTEX,
    fragmentShader: WALL_FRAGMENT,
    uniforms: {
      uTime: neonTime,
      uEdge: { value: color(colours.edge) },
      uGrid: { value: color(colours.grid) },
      uRailShare: { value: RAIL / (RAIL + SKIRT) },
      ...fogUniforms(),
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}
