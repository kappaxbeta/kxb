import * as THREE from 'three'
import type { Trait } from '../sim'
import { time } from './neon'
import { MOODS } from './palette'

/** A planet from outside: continents, city lights, a wire of light round it in its owner's colour. */
export class Globe {
  private material: THREE.ShaderMaterial
  readonly mesh: THREE.Mesh

  constructor(trait: Trait, seed: number, radius: number) {
    const mood = MOODS[trait]
    this.material = new THREE.ShaderMaterial({
      uniforms: { uTime: time, uSea: { value: new THREE.Color(mood.haze) }, uLand: { value: new THREE.Color(mood.line) }, uFlag: { value: new THREE.Color() }, uSeed: { value: seed % 97 }, uCity: { value: 0 }, uAlarm: { value: 0 } },
      vertexShader: 'varying vec3 vAt, vNormal2, vSeen; void main() { vAt = normalize(position); vNormal2 = normalize(normalMatrix * normal); vec4 seen = modelViewMatrix * vec4(position, 1.0); vSeen = seen.xyz; gl_Position = projectionMatrix * seen; }',
      fragmentShader: /* glsl */ `
        uniform float uTime, uSeed, uCity, uAlarm;
        uniform vec3 uSea, uLand, uFlag;
        varying vec3 vAt, vNormal2, vSeen;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float soft(vec3 p) {
          vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          float a = mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y);
          float b = mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y);
          return mix(a, b, f.z);
        }
        void main() {
          float land = soft(vAt * 2.2 + uSeed) * 0.65 + soft(vAt * 5.0 + uSeed) * 0.35;
          float shore = smoothstep(0.5, 0.53, land);
          float up = dot(vNormal2, normalize(vec3(-0.5, 0.7, 0.5)));
          float light = 0.3 + 0.7 * smoothstep(-0.4, 0.9, up);
          vec3 col = mix(uSea * 0.55, uLand * 0.42, shore) * light;
          col += uLand * smoothstep(0.035, 0.0, abs(land - 0.51)) * 0.5;
          float lat = abs(fract(vAt.y * 7.0) - 0.5), wide = fwidth(vAt.y * 7.0);
          col += uSea * (1.0 - smoothstep(wide, wide * 2.2, lat)) * 0.55;
          vec3 block = floor(vAt * 26.0);
          col += vec3(1.0, 0.8, 0.45) * step(0.94 - uCity * 0.12, hash(block)) * shore * smoothstep(0.35, 0.0, length(fract(vAt * 26.0) - 0.5)) * uCity;
          float rim = pow(clamp(1.0 - dot(vNormal2, normalize(-vSeen)), 0.0, 1.0), 2.6);
          vec3 flag = mix(uFlag, vec3(1.0, 0.1, 0.2), uAlarm * (0.5 + 0.5 * sin(uTime * 7.0)));
          gl_FragColor = vec4(col + flag * rim * 0.95, 1.0);
        }
      `,
    })
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), this.material)
  }

  wear(flag: string, city: number, alarm: boolean): void {
    this.material.uniforms.uFlag.value.set(flag)
    this.material.uniforms.uCity.value = city
    this.material.uniforms.uAlarm.value = alarm ? 1 : 0
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}
