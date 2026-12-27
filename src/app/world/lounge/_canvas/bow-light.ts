import * as THREE from 'three'
import { yawOf } from '@/app/world/lounge/_canvas/flare-clock'
import type { Flare } from '@/app/world/_stores/flare-store'

/**
 * The rainbow, without the component: drawn by React on the web (`rainbow-arc.tsx`)
 * and by a plain script on the phone's world page (`world/_phone/flares.ts`).
 */

/** Seconds, and how many of them each end of its life takes. */
export const BOW_LIFE = 8
const SWEEP = 1.3

/** Cells: the main bow's two edges, and how far off the camera it stands. */
const INNER = 10.5
export const OUTER = 13
/** Room for the second bow outside the first. */
const EDGE = 18
export const AHEAD = 16
/** The half ring both bows are drawn on, as `RingGeometry` takes it. */
export const BOW_RING = [5.5, EDGE, 96, 1, 0, Math.PI] as const
const SPARKS = 260

const ARC_VERTEX = `
varying vec2 vAt;
void main() {
  vAt = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const ARC_FRAGMENT = `
precision highp float;
uniform float uTime;
uniform float uFrom;
uniform float uTo;
varying vec2 vAt;

vec3 wheel(float hue) {
  vec3 k = fract(hue + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0));
  return clamp(abs(k * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}

float soft(float t) {
  return smoothstep(0.0, 0.16, t) * smoothstep(1.0, 0.84, t);
}

void main() {
  float r = length(vAt);
  float along = 1.0 - atan(vAt.y, vAt.x) / 3.14159265;

  /* Red outside and violet in, as the real one has it. */
  float first = (r - ${INNER.toFixed(1)}) / ${(OUTER - INNER).toFixed(1)};
  vec3 rgb = wheel((1.0 - first) * 0.8) * soft(first) * 1.15;

  /* The second bow: wider, fainter, and the other way round. */
  float second = (r - 14.6) / 2.6;
  rgb += wheel(second * 0.8) * soft(second) * 0.3;

  /* A glow inside the bow, which is where a real sky is brighter too. */
  rgb += vec3(0.5, 0.6, 1.0) * 0.1 * smoothstep(6.0, ${INNER.toFixed(1)}, r) * step(r, ${INNER.toFixed(1)});

  /* Light running along it, and the feet dissolving into the floor. */
  rgb *= 0.85 + 0.3 * pow(0.5 + 0.5 * sin(along * 26.0 - uTime * 3.2), 6.0);
  rgb *= smoothstep(0.0, 2.2, vAt.y);

  /* Drawn on from one end, and taken off from the same one. */
  float shown = smoothstep(uFrom - 0.06, uFrom, along) * smoothstep(uTo, uTo - 0.06, along);
  /* The tip is hot while it is still travelling. */
  rgb += vec3(1.0) * soft(first) * smoothstep(0.07, 0.0, abs(along - uTo + 0.05)) * step(uTo, 1.0);

  gl_FragColor = vec4(rgb * shown, 1.0);
}
`

const SPARK_VERTEX = `
attribute vec4 aSpark;
uniform float uTime;
uniform float uFrom;
uniform float uTo;
varying vec3 vColour;

void main() {
  /* x: where along the bow. y: where across it. z: its own clock. w: how big. */
  float along = aSpark.x;
  float age = fract(aSpark.z + uTime * 0.38);
  float angle = 3.14159265 * (1.0 - along);
  float r = mix(${INNER.toFixed(1)}, ${OUTER.toFixed(1)}, aSpark.y);

  vec3 at = vec3(cos(angle) * r, sin(angle) * r, 0.0);
  at.x += sin(aSpark.z * 40.0 + uTime) * 0.5 * age;
  at.z += (aSpark.w - 0.5) * 3.0 * age;
  at.y -= age * age * 5.0;

  float shown = step(uFrom, along) * step(along, uTo) * step(0.1, at.y);
  float twinkle = 0.55 + 0.45 * sin(uTime * 9.0 + aSpark.z * 60.0);
  vec3 k = fract((1.0 - aSpark.y) * 0.8 + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0));
  vColour = mix(clamp(abs(k * 6.0 - 3.0) - 1.0, 0.0, 1.0), vec3(1.0), 0.45) * (1.0 - age) * twinkle * shown;

  vec4 view = modelViewMatrix * vec4(at, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = (50.0 + 110.0 * aSpark.w) / max(1.0, -view.z);
}
`

const SPARK_FRAGMENT = `
precision highp float;
varying vec3 vColour;
void main() {
  /* A four-pointed glint rather than a dot. */
  vec2 at = abs(gl_PointCoord - 0.5) * 2.0;
  float glint = max(0.0, 1.0 - (at.x + at.y) * 1.1) + max(0.0, 1.0 - at.x * at.y * 60.0 - length(at)) * 0.7;
  gl_FragColor = vec4(vColour * glint, 1.0);
}
`

/** Both materials read one clock, so a spark never leaves a bow not yet drawn. */
export function makeMaterials() {
  const uniforms = { uTime: { value: 0 }, uFrom: { value: -0.1 }, uTo: { value: 0 } }
  const shared = {
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }
  return {
    uniforms,
    arc: new THREE.ShaderMaterial({
      ...shared,
      vertexShader: ARC_VERTEX,
      fragmentShader: ARC_FRAGMENT,
      side: THREE.DoubleSide,
    }),
    spark: new THREE.ShaderMaterial({
      ...shared,
      vertexShader: SPARK_VERTEX,
      fragmentShader: SPARK_FRAGMENT,
    }),
  }
}

/** Out here because uniforms are written every frame; see `wind` in `flares`. */
export function sweep(uniforms: ReturnType<typeof makeMaterials>['uniforms'], at: number) {
  uniforms.uTime.value = at
  uniforms.uTo.value = (at / SWEEP) * 1.12
  uniforms.uFrom.value = -0.1 + Math.max(0, (at - (BOW_LIFE - SWEEP)) / SWEEP) * 1.2
}

/** Four numbers a spark, and nothing in `position` the shader reads. */
export function makeSparks() {
  const geometry = new THREE.BufferGeometry()
  const each = new Float32Array(SPARKS * 4).map(() => Math.random())
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3))
  geometry.setAttribute('aSpark', new THREE.BufferAttribute(each, 4))
  return geometry
}

/** In front of this camera, on the floor the word was written on. */
export function place(camera: THREE.Camera, flare: Pick<Flare, 'from' | 'towards'>) {
  const ahead = camera.getWorldDirection(new THREE.Vector3()).setY(0)
  // Looking straight down there is no "ahead", so the writer's will do.
  if (ahead.lengthSq() < 1e-4) ahead.set(flare.towards.x, 0, flare.towards.z)
  ahead.normalize()
  const position = camera.position.clone().addScaledVector(ahead, AHEAD)
  position.y = flare.from.y
  return { position, yaw: yawOf(ahead) }
}
