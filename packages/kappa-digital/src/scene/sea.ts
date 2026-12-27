import * as THREE from 'three'
import { BEND, shared } from './world-shader'

/** The digital sea: a grid of light on something that is nearly water, with the sun lying across it. */
export class Sea {
  readonly mesh: THREE.Mesh
  readonly colour = { value: new THREE.Color() }

  constructor() {
    const plane = new THREE.PlaneGeometry(150, 150, 110, 110).rotateX(-Math.PI / 2)
    this.mesh = new THREE.Mesh(
      plane,
      new THREE.ShaderMaterial({
        uniforms: { ...shared, uSea: this.colour },
        vertexShader: /* glsl */ `
          ${BEND}
          uniform float uTime;
          varying vec2 vAt;
          varying float vAway;
          void main() {
            vec4 at = modelMatrix * vec4(position, 1.0);
            vAt = at.xz;
            vAway = length(at.xz - uHere.xz);
            at.y += sin(uTime * 0.9 + at.x * 0.6) * 0.045 + sin(uTime * 0.7 + at.z * 0.8) * 0.045;
            gl_Position = projectionMatrix * viewMatrix * bent(at);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uSea, uHaze, uSun, uHere;
          uniform float uTime, uNight;
          varying vec2 vAt;
          varying float vAway;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main() {
            vec2 grid = abs(fract(vAt * 0.5 + 0.5) - 0.5) * 2.0;
            vec2 soft = fwidth(vAt * 0.5) * 2.0;
            vec2 line = 1.0 - smoothstep(vec2(0.0), vec2(0.03) + soft * 1.4, grid);
            line *= clamp(0.2 / max(soft, vec2(0.001)), 0.0, 1.0);
            float web = max(line.x, line.y);
            vec3 col = mix(uSea, uHaze, smoothstep(4.0, 24.0, vAway) * 0.75);
            col += mix(vec3(0.5, 1.0, 1.0), vec3(1.0, 0.6, 0.95), 0.5 + 0.5 * sin(vAt.x * 0.2 + uTime * 0.3)) * web * (0.28 + 0.25 * uNight);
            // The sun's path, in pixels that blink.
            vec2 cell = floor(vec2(vAt.x * 2.0, vAt.y * 4.0));
            float lane = exp(-pow((vAt.x - uHere.x) * 0.16, 2.0)) * smoothstep(uHere.z - 2.0, uHere.z - 16.0, vAt.y);
            col += uSun * step(0.62, hash(cell + floor(uTime * 2.2 + hash(cell) * 9.0))) * lane * 0.75;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.position.y = -0.42
  }
  /** It goes with the player, a whole number of its own squares at a time. */
  follow(x: number, z: number): void {
    this.mesh.position.x = Math.round(x / 4) * 4
    this.mesh.position.z = Math.round(z / 4) * 4
  }
}
