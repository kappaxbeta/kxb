import * as THREE from 'three'
import type { Piece, View } from './view'

const MANY = 130
const BOX = new THREE.Vector3(26, 16, 44)

/** Pollen by day, fireflies by night: a box of them that wraps round the camera, so it is always full. */
export class Motes implements Piece {
  readonly object: THREE.Points
  private material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uEye: { value: new THREE.Vector3() }, uBox: { value: BOX }, uTime: { value: 0 }, uNight: { value: 0 }, uColour: { value: new THREE.Color() }, uTall: { value: 800 } },
    vertexShader: /* glsl */ `
      uniform vec3 uEye, uBox;
      uniform float uTime, uNight, uTall;
      attribute float seed;
      varying float vBright;
      void main() {
        vec3 at = position * uBox + vec3(sin(uTime * 0.4 + seed * 9.0), sin(uTime * 0.6 + seed * 20.0) * 0.6, cos(uTime * 0.3 + seed * 14.0));
        at = uEye + mod(at - uEye, uBox) - uBox * vec3(0.5, 0.45, 0.95);
        vec4 view = viewMatrix * vec4(at, 1.0);
        vBright = mix(0.4, 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.0 + seed * 2.0) + seed * 60.0), 3.0), uNight) * smoothstep(0.5, 3.0, -view.z);
        gl_Position = projectionMatrix * view;
        gl_PointSize = mix(0.045, 0.15, uNight) * uTall / max(0.6, -view.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColour;
      varying float vBright;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(uColour * vBright * smoothstep(1.0, 0.0, r), 1.0);
      }`,
  })

  constructor() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: MANY * 3 }, () => Math.random()), 3))
    geometry.setAttribute('seed', new THREE.Float32BufferAttribute(Array.from({ length: MANY }, () => Math.random()), 1))
    this.object = new THREE.Points(geometry, this.material)
    this.object.frustumCulled = false
    this.object.renderOrder = 7
  }
  update({ camera, day, time }: View): void {
    const { uniforms } = this.material
    const night = THREE.MathUtils.clamp(day.now.glow - 0.3, 0, 1)
    uniforms.uEye.value.copy(camera.position)
    uniforms.uTime.value = time
    uniforms.uNight.value = night
    uniforms.uColour.value.set('#fff3c0').lerp(FIREFLY, night)
  }
  measure(tall: number, camera: THREE.PerspectiveCamera): void {
    this.material.uniforms.uTall.value = tall / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
  }
  dispose(): void {
    this.object.geometry.dispose()
    this.material.dispose()
  }
}

const FIREFLY = new THREE.Color('#d8ff7a')
