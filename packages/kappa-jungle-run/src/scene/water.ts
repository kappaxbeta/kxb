import * as THREE from 'three'
import { REGION_LONG, REGIONS } from '../course'
import { bend, BEND_HEAD } from './bend'
import type { Piece, View } from './view'

/** What both waters share: noise, and the fog, which a shader of one's own has to do for itself. */
const HEAD = /* glsl */ `
  uniform vec3 uFog, uSun;
  uniform float uThick, uTime;
  varying vec3 vAt;
  varying float vFar;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float misty() { return 1.0 - exp(-uThick * uThick * vFar * vFar); }
`
const VERTEX = /* glsl */ `
  ${BEND_HEAD}
  varying vec3 vAt;
  varying float vFar;
  void main() {
    vec4 at = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      at = instanceMatrix * at;
    #endif
    at = modelMatrix * at;
    vAt = at.xyz;
    vec4 view = viewMatrix * bent(at);
    vFar = -view.z;
    gl_Position = projectionMatrix * view;
  }
`

function waterMaterial(fragment: string, more: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...bend, uFog: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uThick: { value: 0.01 } },
    vertexShader: VERTEX,
    fragmentShader: `${HEAD}${fragment}`,
    ...more,
  })
}

function dye(material: THREE.ShaderMaterial, { day }: View): void {
  material.uniforms.uFog.value.copy(day.now.fog)
  material.uniforms.uSun.value.copy(day.now.sun)
  material.uniforms.uThick.value = day.now.thick
}

/** The river far below, with the mist lying on it. */
export class River implements Piece {
  readonly object: THREE.Mesh
  private material = waterMaterial(/* glsl */ `
    void main() {
      vec2 p = vAt.xz * vec2(0.16, 0.07);
      float flow = noise(p + vec2(0.0, uTime * 0.5)) * 0.6 + noise(p * 2.7 + vec2(uTime * 0.2, uTime * 0.9)) * 0.4;
      vec3 col = mix(uFog * 0.42, uFog * 0.75, flow);
      col += uSun * smoothstep(0.72, 0.8, flow) * 0.25;
      float mist = noise(vAt.xz * 0.045 + uTime * 0.06);
      col = mix(col, uFog, clamp(0.25 + mist * 0.55 + misty(), 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`)

  constructor() {
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(260, 330, 10, 60).rotateX(-Math.PI / 2), this.material)
    this.object.frustumCulled = false
  }
  update(view: View): void {
    this.object.position.set(0, -16, -view.s - 110)
    dye(this.material, view)
  }
  dispose(): void {
    this.object.geometry.dispose()
    this.material.dispose()
  }
}

const FALLS = 14

/** Falling water down both sides, where the falls are. */
export class Falls implements Piece {
  readonly object: THREE.InstancedMesh
  private material = waterMaterial(
    /* glsl */ `
    void main() {
      float lane = floor(vAt.z * 0.9 + vAt.x * 0.9);
      float run = noise(vec2(vAt.z * 1.4 + vAt.x, vAt.y * 0.16 + uTime * (2.2 + hash(vec2(lane, 1.0)))));
      float fine = noise(vec2(vAt.z * 5.0, vAt.y * 0.5 + uTime * 5.5));
      vec3 col = mix(vec3(0.33, 0.72, 0.82), vec3(1.0), smoothstep(0.35, 0.75, run * 0.7 + fine * 0.4));
      float foam = smoothstep(-6.0, -15.0, vAt.y);
      col = mix(col * (0.55 + uSun * 0.5), uFog * 1.15, max(misty(), foam * 0.8));
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
    { side: THREE.DoubleSide },
  )
  private lap = -1

  constructor() {
    // A sheet that comes over an edge and falls, rather than a flat strip.
    const shape = new THREE.PlaneGeometry(9, 46, 6, 10)
    const at = shape.getAttribute('position')
    for (let n = 0; n < at.count; n += 1) at.setZ(n, Math.max(0, at.getY(n) - 17) ** 2 * -0.12 + Math.cos(at.getX(n) * 0.5) * 0.5)
    this.object = new THREE.InstancedMesh(shape.translate(0, 6, 0), this.material, FALLS)
    this.object.frustumCulled = false
  }

  update(view: View): void {
    // One set of falls, put down wherever they are next.
    const index = REGIONS.findIndex((one) => one.id === 'falls')
    const round = REGION_LONG * REGIONS.length
    const lap = Math.max(0, Math.floor((view.s - (index + 1) * REGION_LONG - 60) / round) + 1)
    if (lap !== this.lap) {
      this.lap = lap
      const matrix = new THREE.Matrix4()
      for (let n = 0; n < FALLS; n += 1) {
        const side = n % 2 === 0 ? -1 : 1
        const s = lap * round + index * REGION_LONG + 20 + (n / FALLS) * (REGION_LONG - 30)
        matrix.makeRotationY(-side * (Math.PI / 2 - 0.35)).setPosition(side * (17 + ((n * 7) % 5) * 1.6), 0, -s)
        this.object.setMatrixAt(n, matrix)
      }
      this.object.instanceMatrix.needsUpdate = true
    }
    dye(this.material, view)
  }
  dispose(): void {
    this.object.geometry.dispose()
    this.object.dispose()
    this.material.dispose()
  }
}
