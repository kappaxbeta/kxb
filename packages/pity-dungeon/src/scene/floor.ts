import * as THREE from 'three'
import { ALL, indexOf, SIZE, type Run } from '../rules'
import { CYAN, now, pattern, PINK, time, VIOLET } from './palette'

/**
 * Everything flat on one sheet: the tiles, what is about to happen to them, and
 * the dark water outside with the sun lying in it.
 *
 * The lit tiles are the most important thing on the screen, so they get what
 * nothing else has: red, stripes, and a beat.
 */
export class Floor {
  private cells = new THREE.DataTexture(new Uint8Array(SIZE * SIZE * 4), SIZE, SIZE, THREE.RGBAFormat)
  readonly uniforms = {
    uTime: time,
    uPattern: pattern,
    uTileA: now.tileA,
    uTileB: now.tileB,
    uSea: now.sea,
    uDeep: now.deep,
    uHaze: now.haze,
    uSun: now.sun,
    uLow: now.low,
    uCells: { value: this.cells },
    uOne: { value: new THREE.Color(CYAN) },
    uTwo: { value: new THREE.Color(PINK) },
    uBoth: { value: new THREE.Color(VIOLET) },
    /** Your tile: x and z, and how sure you are of it. */
    uYou: { value: new THREE.Vector3(0, 0, 0) },
    /** The tile under the pointer. */
    uPick: { value: new THREE.Vector3(0, 0, 0) },
  }
  private material = new THREE.ShaderMaterial({
    uniforms: this.uniforms,
    vertexShader: 'varying vec2 vAt; varying float vFar; void main() { vAt = position.xz; vec4 seen = modelViewMatrix * vec4(position, 1.0); vFar = -seen.z; gl_Position = projectionMatrix * seen; }',
    fragmentShader: /* glsl */ `
      const float SIZE = ${SIZE.toFixed(1)};
      uniform float uTime;
      uniform vec3 uTileA, uTileB, uSea, uDeep, uHaze, uSun, uLow, uOne, uTwo, uBoth, uPattern, uYou, uPick;
      uniform sampler2D uCells;
      varying vec2 vAt;
      varying float vFar;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
      float tube(float d, float wide) { float w = fwidth(d); return 1.0 - smoothstep(wide, wide + w * 1.4, abs(d)); }
      vec3 water(vec2 p, vec3 shallow, vec3 deep) {
        float wave = soft(p * vec2(1.3, 3.4) + vec2(uTime * 0.22, uTime * 0.1)) * 0.6 + soft(p * vec2(3.1, 7.0) - uTime * 0.17) * 0.4;
        return mix(deep, shallow, wave) + uSun * smoothstep(0.74, 0.86, wave) * 0.16;
      }
      // Squiggles and crumbs, the way a carpet was in 1991.
      float carpet(vec2 p, float seed) {
        vec2 c = floor(p), f = fract(p) - 0.5;
        float r = hash(c + seed) * 6.28;
        f = mat2(cos(r), -sin(r), sin(r), cos(r)) * f;
        float dash = step(abs(f.y + sin(f.x * 16.0) * 0.07), 0.055) * step(abs(f.x), 0.26);
        return dash * step(0.45, hash(c * 1.7 + seed));
      }
      void main() {
        vec2 p = vAt + SIZE * 0.5;
        vec2 c = floor(p), f = fract(p) - 0.5;
        vec2 out2 = max(max(-p, p - SIZE), 0.0);
        float off = length(out2);
        vec3 col;
        if (off <= 0.0) {
          vec4 cell = floor(texture2D(uCells, (c + 0.5) / SIZE) * 255.0 + 0.5);
          float inner = max(abs(f.x), abs(f.y));
          float check = mod(c.x + c.y, 2.0);
          vec3 tile = mix(uTileA, uTileB, check);
          vec3 court = tile + uHaze * 0.16 * (0.5 - dot(f, normalize(vec2(0.6, 1.0))));
          vec2 bit = fract(p * 4.0) - 0.5;
          vec3 pool = mix(tile, uTileB, 0.3) * (0.82 + 0.22 * hash(floor(p * 4.0))) * (1.0 - 0.3 * smoothstep(0.42, 0.5, max(abs(bit.x), abs(bit.y))));
          float light = soft(p * 2.3 + vec2(uTime * 0.5, uTime * 0.23)) + soft(p * 3.7 - vec2(uTime * 0.37, uTime * 0.6));
          pool += uSun * smoothstep(0.12, 0.0, abs(light - 1.0)) * 0.3;
          vec3 office = tile * 1.05 + uOne * carpet(p * 2.6, 1.0) * 0.4 + uTwo * carpet(p * 2.6 + 7.3, 5.0) * 0.5 + uSun * carpet(p * 3.4 + 2.1, 9.0) * 0.3;
          col = court * uPattern.x + pool * uPattern.y + office * uPattern.z;
          col *= 1.0 - 0.5 * smoothstep(0.465, 0.5, inner);

          // Where it is going to hurt. One still counting is only the outline.
          if (cell.g > 0.5) {
            float now2 = step(2.5, cell.g), soon = step(1.5, cell.g);
            float beat = 0.72 + 0.28 * sin(uTime * 9.0);
            float stripe = step(0.5, fract((p.x + p.y) * 2.5 - uTime * 0.9));
            vec3 red = mix(vec3(1.0, 0.62, 0.12), vec3(1.0, 0.06, 0.2), now2);
            col = mix(col, red * mix(0.55, 0.85, stripe), now2 * (0.62 + 0.2 * beat) + (1.0 - now2) * 0.2 * (1.0 + soon) * stripe);
            col += red * tube(inner - 0.43, 0.03) * (0.6 + 0.6 * beat * soon);
          }
          float mine = max(abs(vAt.x - uYou.x), abs(vAt.y - uYou.y));
          col += vec3(1.0, 0.85, 0.7) * uYou.z * (tube(mine - 0.44, 0.022) * 0.9 + step(mine, 0.44) * 0.1);
          float at2 = max(abs(vAt.x - uPick.x), abs(vAt.y - uPick.y));
          col += vec3(0.6, 1.0, 1.0) * uPick.z * tube(at2 - 0.4, 0.02) * 0.7;
        } else {
          col = water(vAt * 0.6, uSea, uDeep);
          vec2 line = abs(fract(vAt * 0.5) - 0.5);
          vec2 w = fwidth(vAt * 0.5);
          float grid = max(1.0 - smoothstep(w.x * 0.8, w.x * 2.0, 0.5 - line.x), 1.0 - smoothstep(w.y * 0.8, w.y * 2.0, 0.5 - line.y));
          col += mix(uTwo, uBoth, 0.5) * grid * 0.26;
          col += mix(uTwo, uOne, step(vAt.x, 0.0)) * 0.5 * exp(-off * 2.2);
          // The sun, lying in it behind the back wall.
          vec2 q = vec2(vAt.x, -vAt.y - SIZE * 0.5 - 2.6) / 4.4;
          q.x += (soft(vec2(q.y * 9.0, uTime * 0.8)) - 0.5) * 0.07;
          float r = length(q);
          float slat = fract(q.y * 4.6 + uTime * 0.09);
          float cut = mix(1.0, step(clamp(0.16 - q.y * 0.5, 0.05, 0.7), slat), step(q.y, 0.35));
          col = mix(col, mix(uLow, uSun, smoothstep(-0.8, 0.9, q.y)), smoothstep(1.01, 0.99, r) * cut * 0.92);
          col += uLow * exp(-max(0.0, r - 1.0) * 1.8) * 0.3 * step(1.0, r);
        }
        col = mix(col, uHaze, smoothstep(24.0, 140.0, vFar));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  readonly mesh = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), this.material)

  constructor() {
    this.cells.magFilter = this.cells.minFilter = THREE.NearestFilter
    this.mesh.frustumCulled = false
  }

  /** Lights up what the beasts are about to do: 1 and 2 are still counting, 3 is next. */
  light(run: Run | null): void {
    const data = this.cells.image.data as Uint8Array
    data.fill(0)
    for (const { plan, stun } of run?.beasts ?? []) {
      if (stun > 0 || (plan.do !== 'strike' && plan.do !== 'fuse')) continue
      const how = plan.do === 'strike' ? 3 : plan.left > 1 ? 1 : 2
      for (const spot of plan.tiles) data[indexOf(spot) * 4 + 1] = Math.max(data[indexOf(spot) * 4 + 1], how)
    }
    for (const spot of ALL) data[indexOf(spot) * 4 + 3] = 255
    this.cells.needsUpdate = true
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
    this.cells.dispose()
  }
}
