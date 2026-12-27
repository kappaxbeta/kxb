import * as THREE from 'three'
import type { Dir, Room } from '../rules'
import { now, time } from './palette'

/** The tiles, the water between them, and the arrows that run across when somebody asks which way. */
const MOST = 8
/** x to the right, y down the page: how ../rules counts. */
export const WAYS: readonly [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]]

export class Floor {
  private cells = new THREE.DataTexture(new Uint8Array(MOST * MOST * 4), MOST, MOST, THREE.RGBAFormat)
  private uniforms = {
    uTime: time,
    uTileA: now.tileA,
    uTileB: now.tileB,
    uSun: now.sun,
    uLow: now.low,
    uCells: { value: this.cells },
    uSize: { value: new THREE.Vector2(5, 5) },
    /** Which way, and how sure. */
    uWay: { value: new THREE.Vector3(0, 0, 0) },
  }
  private material = new THREE.ShaderMaterial({
    uniforms: this.uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTileA, uTileB, uSun, uLow, uWay;
      uniform vec2 uSize;
      uniform sampler2D uCells;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
      float wetAt(vec2 c) { return c.x < 0.0 || c.y < 0.0 || c.x >= uSize.x || c.y >= uSize.y ? 0.0 : step(0.5, texture2D(uCells, (c + 0.5) / ${MOST.toFixed(1)}).r); }
      void main() {
        vec2 p = vUv * uSize;
        vec2 c = floor(p), f = fract(p) - 0.5;
        float inner = max(abs(f.x), abs(f.y));
        vec3 tile = mix(uTileA, uTileB, mod(c.x + c.y, 2.0));
        vec3 col = tile * (1.0 + 0.22 * dot(-f, vec2(0.5, 0.8)));
        col += uSun * 0.1 * smoothstep(0.45, 0.41, inner) * step(0.36, inner);
        col *= 1.0 - 0.45 * smoothstep(0.465, 0.5, inner);
        if (wetAt(c) > 0.5) {
          float light = soft(p * 2.6 + vec2(uTime * 0.5, uTime * 0.23)) + soft(p * 4.1 - vec2(uTime * 0.37, uTime * 0.6));
          vec3 water = mix(vec3(0.0, 0.26, 0.5), vec3(0.05, 0.62, 0.78), soft(p * 1.7 - uTime * 0.2));
          water += vec3(0.7, 1.0, 1.0) * smoothstep(0.14, 0.0, abs(light - 1.0)) * 0.5;
          // A lip on the sides where the floor goes on, and none towards more water.
          vec2 side = sign(f);
          float lip = max(smoothstep(0.38, 0.42, abs(f.x)) * (1.0 - wetAt(c + vec2(side.x, 0.0))), smoothstep(0.38, 0.42, abs(f.y)) * (1.0 - wetAt(c + vec2(0.0, side.y))));
          col = mix(water, vec3(0.92, 0.88, 1.0), lip);
        }
        // Chevrons, all of them going the way it should go.
        vec2 way = uWay.xy;
        float along = dot(p, way), across = abs(dot(p - uSize * 0.5, vec2(-way.y, way.x)));
        float chevron = fract((along + across * 0.8) * 0.5 - uTime * 0.9);
        col = mix(col, vec3(1.0, 0.86, 0.35), uWay.z * step(chevron, 0.3) * step(across, 1.3) * 0.72);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  readonly mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.material)

  constructor() {
    this.cells.magFilter = this.cells.minFilter = THREE.NearestFilter
  }

  lay(room: Room): void {
    const data = this.cells.image.data as Uint8Array
    data.fill(0)
    for (const tile of room.pools) data[(Math.floor(tile / room.wide) * MOST + (tile % room.wide)) * 4] = 255
    this.cells.needsUpdate = true
    this.uniforms.uSize.value.set(room.wide, room.high)
    this.mesh.scale.set(room.wide, 1, room.high)
  }

  point(dir: Dir | null): void {
    const way = this.uniforms.uWay.value
    if (dir === null) way.z = 0
    else way.set(WAYS[dir][0], WAYS[dir][1], 1)
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
    this.cells.dispose()
  }
}
