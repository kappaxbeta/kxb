import * as THREE from 'three'
import { at, HIGH, landOf, WIDE, type Ground, type Land } from '../sim'
import { CYAN, dawn, GOLD, now, PINK, time, VIOLET } from './palette'

/**
 * Everything flat, on one sheet: the checkerboard, the road and its light, the
 * pools, and the sea around it with the sun lying in it.
 *
 * What is where is a picture one pixel to a cell. The road draws its own kerbs
 * by looking at its neighbours in that picture, so there is no geometry to
 * build when a new land is dealt.
 */
const CODE: Record<Ground, number> = { free: 0, road: 1, pool: 4, glow: 5, tower: 6 }

export class Floor {
  private cells = new THREE.DataTexture(new Uint8Array(WIDE * HIGH * 4), WIDE, HIGH, THREE.RGBAFormat)
  private seed = -1
  readonly uniforms = {
    uTime: time,
    uDawn: dawn,
    uTileA: now.tileA,
    uTileB: now.tileB,
    uRoad: now.road,
    uSea: now.sea,
    uDeep: now.deep,
    uHaze: now.haze,
    uSun: now.sun,
    uLow: now.low,
    uCells: { value: this.cells },
    uSize: { value: new THREE.Vector2(WIDE, HIGH) },
    uOne: { value: new THREE.Color(CYAN) },
    uTwo: { value: new THREE.Color(PINK) },
    uBoth: { value: new THREE.Color(VIOLET) },
    uGold: { value: new THREE.Color(GOLD) },
    /** Which way the far edge of the board is, and how low the camera is looking. */
    uAhead: { value: new THREE.Vector2(0, -1) },
    uLean: { value: 0.85 },
    /** A circle on the ground: x, z, how far, and how much of it to show. */
    uRing: { value: new THREE.Vector4(0, 0, 0, 0) },
    uRingColour: { value: new THREE.Color(CYAN) },
    /** The tile under the finger: x, z, and 1 for yes, 2 for no. */
    uPick: { value: new THREE.Vector3(0, 0, 0) },
    /** Every tile that could be built on, lit a little: 0 or 1. */
    uOffer: { value: 0 },
    /** The gate the sender has chosen: 0, 1, or -1 for not the sender. */
    uGate: { value: -1 },
  }
  private material = new THREE.ShaderMaterial({
    uniforms: this.uniforms,
    vertexShader: 'varying vec2 vAt; varying float vFar; void main() { vAt = position.xz; vec4 seen = modelViewMatrix * vec4(position, 1.0); vFar = -seen.z; gl_Position = projectionMatrix * seen; }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uDawn, uLean, uOffer, uGate;
      uniform vec3 uTileA, uTileB, uRoad, uSea, uDeep, uHaze, uSun, uLow, uOne, uTwo, uBoth, uGold, uRingColour, uPick;
      uniform vec2 uSize, uAhead;
      uniform vec4 uRing;
      uniform sampler2D uCells;
      varying vec2 vAt;
      varying float vFar;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
      vec4 cellAt(vec2 c) { return (c.x < 0.0 || c.y < 0.0 || c.x >= uSize.x || c.y >= uSize.y) ? vec4(0.0) : floor(texture2D(uCells, (c + 0.5) / uSize) * 255.0 + 0.5); }
      bool road(float kind) { return kind > 0.5 && kind < 3.5; }
      float tube(float d, float wide) { float w = fwidth(d); return 1.0 - smoothstep(wide, wide + w * 1.4, abs(d)); }
      vec3 water(vec2 p, vec3 shallow, vec3 deep) {
        float wave = soft(p * vec2(1.3, 3.4) + vec2(uTime * 0.22, uTime * 0.1)) * 0.6 + soft(p * vec2(3.1, 7.0) - uTime * 0.17) * 0.4;
        vec3 col = mix(deep, shallow, wave);
        return col + uSun * smoothstep(0.74, 0.86, wave) * (0.12 + 0.25 * uDawn);
      }
      void main() {
        vec2 p = vAt + uSize * 0.5;
        vec2 c = floor(p), f = fract(p) - 0.5;
        vec2 out2 = max(max(-p, p - uSize), 0.0);
        float off = length(out2);
        vec3 col;
        if (off <= 0.0) {
          vec4 cell = cellAt(c);
          float kind = cell.r;
          if (road(kind)) {
            vec3 light = kind < 1.5 ? uOne : kind < 2.5 ? uTwo : uBoth;
            col = uRoad * (0.85 + 0.3 * soft(p * 6.0));
            // The light runs towards the tower, in chevrons.
            vec2 way = cell.b < 0.5 ? vec2(1.0, 0.0) : cell.b < 1.5 ? vec2(0.0, -1.0) : vec2(0.0, 1.0);
            float along = dot(f, way) + cell.g, side = abs(dot(f, vec2(way.y, -way.x)));
            float arrow = fract(along + side * 0.9 - uTime * 0.7);
            float beat = 0.35 + 0.65 * smoothstep(0.75, 1.0, fract((along - uTime * 2.4) / 9.0));
            col += light * smoothstep(0.0, 0.05, arrow) * smoothstep(0.2, 0.12, arrow) * step(side, 0.24) * 0.6 * beat;
            float kerb = 0.0;
            if (!road(cellAt(c + vec2(1, 0)).r) && cellAt(c + vec2(1, 0)).r != 6.0) kerb = max(kerb, tube(0.46 - f.x, 0.03));
            if (!road(cellAt(c - vec2(1, 0)).r) && c.x > 0.5) kerb = max(kerb, tube(0.46 + f.x, 0.03));
            if (!road(cellAt(c + vec2(0, 1)).r)) kerb = max(kerb, tube(0.46 - f.y, 0.03));
            if (!road(cellAt(c - vec2(0, 1)).r)) kerb = max(kerb, tube(0.46 + f.y, 0.03));
            float chosen = (uGate > -0.5 && (abs(kind - 1.0 - uGate) < 0.5 || kind > 2.5)) ? 1.0 : uGate > -0.5 ? 0.35 : 0.8;
            col += light * kerb * chosen;
            col += light * 0.09 * chosen;
          } else {
            float check = mod(c.x + c.y, 2.0);
            float inner = max(abs(f.x), abs(f.y));
            col = mix(uTileA, uTileB, check);
            // Polished: the sky is a little in it.
            col += uHaze * 0.12 * (0.5 - dot(f, normalize(vec2(0.6, 1.0)))) ;
            col *= 1.0 - 0.45 * smoothstep(0.47, 0.5, inner);
            if (kind > 3.5 && kind < 4.5) {
              vec2 e = vec2(cellAt(c + vec2(sign(f.x), 0)).r, cellAt(c + vec2(0, sign(f.y))).r);
              vec2 rim = step(vec2(0.5), abs(e - 4.0)) * abs(f);
              float edge = max(rim.x, rim.y);
              vec3 wet = water(p, mix(uSea, uOne, 0.4), uDeep);
              col = mix(wet, mix(uTileB, vec3(1.0), 0.35), smoothstep(0.36, 0.38, edge));
              col += uOne * tube(edge - 0.37, 0.012) * 0.6;
            } else if (kind > 4.5 && kind < 5.5) {
              float pulse = 0.65 + 0.35 * sin(uTime * 2.4 + c.x);
              float star = abs(f.x) * abs(f.y);
              col = mix(col, uGold, 0.22 * pulse);
              col += uGold * (smoothstep(0.012, 0.004, star) * smoothstep(0.42, 0.1, length(f)) * 0.55 + tube(inner - 0.42, 0.018) * 0.7) * pulse;
            } else if (kind > 5.5) {
              col = mix(col, vec3(0.9, 0.8, 1.0), 0.3);
            }
            if (uOffer > 0.5 && (kind < 0.5 || (kind > 4.5 && kind < 5.5))) col += mix(uOne, uGold, step(4.5, kind)) * (0.1 + 0.05 * sin(uTime * 5.0) + tube(inner - 0.4, 0.014) * 0.45);
          }
        } else if (off < 2.0) {
          // The terrace: bigger, paler tiles, and a rim of light where the board starts.
          vec2 big = floor(p / 1.0);
          vec2 g = fract(p) - 0.5;
          col = mix(mix(uTileB, vec3(1.0, 0.94, 1.0), 0.22), mix(uTileA, vec3(1.0), 0.1), mod(big.x + big.y, 2.0));
          col *= 0.86 - 0.35 * smoothstep(0.47, 0.5, max(abs(g.x), abs(g.y)));
          col += mix(uTwo, uOne, step(0.5, p.y / uSize.y)) * (tube(off - 0.05, 0.05) * 0.9 + 0.16 * exp(-off * 3.0));
          col += uOne * tube(off - 1.95, 0.04) * 0.55;
        } else {
          vec2 s = vAt;
          col = water(s * 0.6, uSea, uDeep);
          vec2 line = abs(fract(s * 0.5) - 0.5);
          vec2 w = fwidth(s * 0.5);
          float grid = max(1.0 - smoothstep(w.x * 0.8, w.x * 2.0, 0.5 - line.x), 1.0 - smoothstep(w.y * 0.8, w.y * 2.0, 0.5 - line.y));
          col += mix(uTwo, uBoth, 0.5) * grid * 0.28 * (1.0 - 0.6 * uDawn);
          col += uOne * 0.35 * exp(-(off - 2.0) * 1.7);
          // The sun, lying in the sea beyond the far edge. It comes nearer all night.
          vec2 side = vec2(-uAhead.y, uAhead.x);
          float half2 = dot(abs(uAhead), uSize) * 0.5;
          vec2 q = vec2(dot(s, side), (dot(s, uAhead) - half2 - mix(8.6, 6.8, uDawn)) * uLean) / 6.2;
          q.x += (soft(vec2(q.y * 9.0, uTime * 0.8)) - 0.5) * 0.07;
          float r = length(q);
          float slat = fract(q.y * 4.6 + uTime * 0.09);
          float cut = mix(1.0, step(clamp(0.16 - q.y * 0.5, 0.05, 0.7), slat), step(q.y, 0.35));
          float up = smoothstep(1.01, 0.99, r) * cut;
          col = mix(col, mix(uLow, uSun, smoothstep(-0.8, 0.9, q.y)), up * 0.92);
          col += uLow * exp(-max(0.0, r - 1.0) * 1.8) * 0.3 * step(1.0, r);
        }
        if (uRing.w > 0.0) {
          float away = length(vAt - uRing.xy) - uRing.z;
          col += uRingColour * (tube(away, 0.035) * 0.9 + step(away, 0.0) * (0.1 + 0.05 * sin(uTime * 4.0))) * uRing.w;
        }
        if (uPick.z > 0.5) {
          vec2 t = abs(vAt - uPick.xy);
          float box2 = max(t.x, t.y);
          vec3 say = uPick.z > 1.5 ? vec3(1.0, 0.12, 0.3) : vec3(0.75, 1.0, 0.95);
          col += say * (tube(box2 - 0.46, 0.035) * 1.1 + step(box2, 0.46) * 0.16);
        }
        col = mix(col, uHaze, smoothstep(30.0, 170.0, vFar));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  readonly mesh = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), this.material)

  constructor() {
    this.cells.magFilter = this.cells.minFilter = THREE.NearestFilter
    this.mesh.frustumCulled = false
  }

  deal(seed: number): void {
    if (seed === this.seed) return
    this.seed = seed
    paint(this.cells.image.data as Uint8Array, landOf(seed))
    this.cells.needsUpdate = true
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
    this.cells.dispose()
  }
}

/** Per cell: what it is, how far along the road it is, and which way the road leaves it. */
function paint(data: Uint8Array, land: Land): void {
  data.fill(0)
  land.ground.forEach((kind, index) => (data[index * 4] = CODE[kind]))
  land.roads.forEach(({ cells }, gate) =>
    cells.forEach(([x, y], index) => {
      const to = at(x, y) * 4
      const next = cells[index + 1]
      data[to] = index >= land.shared[gate] ? 3 : gate + 1
      data[to + 1] = index
      data[to + 2] = !next || next[0] !== x ? 0 : next[1] < y ? 1 : 2
      data[to + 3] = 255
    }),
  )
  data[at(...(land.tower as [number, number])) * 4] = CODE.tower
}
