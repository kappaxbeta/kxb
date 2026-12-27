import * as THREE from 'three'
import { cell, landOf, SIDE, type Planet } from '../sim'
import { haze, time } from './neon'
import type { Mood } from './palette'

/**
 * The land itself: one flat sheet and a small picture of what is on each cell.
 *
 * Red is what sort of ground it is, green is a street, blue is what the player
 * is being shown about it. Fields glow, chasms are holes, streets have dashes
 * down the middle, and all of it is worked out per pixel from that picture.
 */
export class Ground {
  readonly group = new THREE.Group()
  private picture = new Uint8Array(SIDE * SIDE * 4)
  private texture = new THREE.DataTexture(this.picture, SIDE, SIDE, THREE.RGBAFormat)
  private uniforms = {
    uTime: time, uHaze: haze.colour, uNear: haze.near, uFar: haze.far,
    uLand: { value: this.texture }, uGround: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uGrid: { value: 0 },
  }
  private sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(SIDE, SIDE).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `varying vec2 vCell; varying float vFar;
        void main() { vCell = position.xz + ${(SIDE / 2).toFixed(1)}; vec4 seen = modelViewMatrix * vec4(position, 1.0); vFar = -seen.z; gl_Position = projectionMatrix * seen; }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uLand;
        uniform float uTime, uNear, uFar, uGrid;
        uniform vec3 uHaze, uGround, uLine;
        varying vec2 vCell;
        varying float vFar;
        const float SIDE = ${SIDE.toFixed(1)};
        vec4 look(vec2 at) { return (at.x < 0.0 || at.y < 0.0 || at.x >= SIDE || at.y >= SIDE) ? vec4(1.0, 0.0, 0.0, 1.0) : texture2D(uLand, (floor(at) + 0.5) / SIDE); }
        float kind(vec2 at) { return floor(look(at).r * 255.0 / 40.0 + 0.5); }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          vec4 here = look(vCell);
          float what = floor(here.r * 255.0 / 40.0 + 0.5);
          if (what > 4.5) discard;
          vec2 in_ = fract(vCell);
          vec2 d2 = min(in_, 1.0 - in_);
          float d = min(d2.x, d2.y);
          float soft = max(fwidth(vCell.x), fwidth(vCell.y));
          float line = 1.0 - smoothstep(0.012 + soft * 0.4, 0.012 + soft * 1.6, d);
          line *= clamp(0.06 / soft, 0.25, 1.0);
          vec3 col = uGround * (0.85 + 0.3 * hash(floor(vCell)));
          col += uLine * line * (0.2 + uGrid * 0.4);
          vec3 vein = vec3(0.0);
          if (what > 0.5 && what < 1.5) col = mix(col, vec3(0.02, 0.09, 0.1), 0.6);
          if (what > 1.5 && what < 2.5) vein = vec3(0.6, 0.66, 1.0);
          if (what > 2.5 && what < 3.5) vein = vec3(0.1, 0.85, 0.72);
          if (what > 3.5) vein = vec3(1.0, 0.68, 0.06);
          if (what > 1.5) {
            float stripe = smoothstep(0.35, 0.5, abs(fract((vCell.x + vCell.y) * 1.5) - 0.5));
            col = mix(col, vein * 0.22, 0.75) + vein * stripe * 0.16;
          }
          // The brink of a chasm, and of the world.
          float brink = 0.0;
          if (kind(vCell + vec2(1.0, 0.0)) > 4.5 || vCell.x > SIDE - 1.0) brink = max(brink, smoothstep(0.85, 1.0, in_.x));
          if (kind(vCell - vec2(1.0, 0.0)) > 4.5 || vCell.x < 1.0) brink = max(brink, smoothstep(0.15, 0.0, in_.x));
          if (kind(vCell + vec2(0.0, 1.0)) > 4.5 || vCell.y > SIDE - 1.0) brink = max(brink, smoothstep(0.85, 1.0, in_.y));
          if (kind(vCell - vec2(0.0, 1.0)) > 4.5 || vCell.y < 1.0) brink = max(brink, smoothstep(0.15, 0.0, in_.y));
          col += uLine * brink * 0.9;
          if (here.g > 0.5) {
            float n = look(vCell - vec2(0.0, 1.0)).g, s = look(vCell + vec2(0.0, 1.0)).g, w = look(vCell - vec2(1.0, 0.0)).g, e = look(vCell + vec2(1.0, 0.0)).g;
            float kerb = 0.0;
            if (n < 0.5) kerb = max(kerb, smoothstep(0.13, 0.07, in_.y));
            if (s < 0.5) kerb = max(kerb, smoothstep(0.87, 0.93, in_.y));
            if (w < 0.5) kerb = max(kerb, smoothstep(0.13, 0.07, in_.x));
            if (e < 0.5) kerb = max(kerb, smoothstep(0.87, 0.93, in_.x));
            float dash = 0.0;
            if (w > 0.5 || e > 0.5) dash = max(dash, step(abs(in_.y - 0.5), 0.045) * step(0.5, fract(vCell.x * 2.0 - uTime * 0.6)));
            if (n > 0.5 || s > 0.5) dash = max(dash, step(abs(in_.x - 0.5), 0.045) * step(0.5, fract(vCell.y * 2.0 - uTime * 0.6)));
            col = vec3(0.035, 0.03, 0.075) + vec3(0.1, 0.8, 1.0) * kerb * 0.75 + vec3(1.0, 0.75, 0.2) * dash * 0.7;
          }
          if (here.b > 0.1) {
            vec3 say = here.b > 0.9 ? vec3(1.0, 0.1, 0.25) : here.b > 0.6 ? vec3(0.2, 1.0, 0.6) : vec3(0.2, 0.7, 1.0);
            col = mix(col, say, 0.3 + 0.12 * sin(uTime * 5.0)) + say * line * 0.6;
          }
          col = mix(col, uHaze, smoothstep(uNear, uFar, vFar) * 0.85);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  )
  /** Far below, in case anybody looks over the edge: the grid that goes on for ever. */
  private deep = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: 'varying vec2 vAt; varying float vFar; void main() { vAt = position.xz; vec4 seen = modelViewMatrix * vec4(position, 1.0); vFar = length(seen.xyz); gl_Position = projectionMatrix * seen; }',
      fragmentShader: /* glsl */ `
        uniform vec3 uHaze, uLine, uGround;
        uniform float uTime, uFar;
        varying vec2 vAt;
        varying float vFar;
        void main() {
          vec2 grid = vAt / 6.0 + vec2(0.0, uTime * 0.12);
          vec2 wide = fwidth(grid);
          vec2 d = abs(fract(grid - 0.5) - 0.5);
          float line = max(1.0 - smoothstep(0.0, wide.x * 1.6 + 0.012, d.x), 1.0 - smoothstep(0.0, wide.y * 1.6 + 0.012, d.y));
          vec3 col = uGround * 0.3 + uLine * line * 0.42;
          gl_FragColor = vec4(mix(col, uHaze, smoothstep(30.0, uFar * 1.7, vFar)), 1.0);
        }
      `,
    }),
  )
  private cliff = new THREE.Mesh(new THREE.CylinderGeometry(SIDE * Math.SQRT1_2, SIDE * 0.55, 3.4, 4, 1, true, Math.PI / 4), new THREE.MeshBasicMaterial({ color: '#0d0524' }))

  constructor() {
    this.texture.magFilter = THREE.NearestFilter
    this.texture.minFilter = THREE.NearestFilter
    // The citadel, and not the middle of the sheet, is at zero.
    this.group.position.set(-0.5, 0, -0.5)
    this.deep.position.y = -7
    this.cliff.position.y = -1.72
    this.group.add(this.deep, this.cliff, this.sheet)
  }

  wear(mood: Mood): void {
    this.uniforms.uGround.value.set(mood.ground)
    this.uniforms.uLine.value.set(mood.line)
    ;(this.cliff.material as THREE.MeshBasicMaterial).color.set(mood.ground).multiplyScalar(0.5)
  }

  /** `marks` are cells to show something about: 1 blue, 2 yes, 3 no. */
  paint(planet: Planet, marks: ReadonlyMap<number, 1 | 2 | 3>, grid: boolean): void {
    const land = landOf(planet)
    this.uniforms.uGrid.value = grid ? 1 : 0
    for (let index = 0; index < land.length; index += 1) {
      this.picture[index * 4] = land[index] * 40
      this.picture[index * 4 + 1] = 0
      this.picture[index * 4 + 2] = (marks.get(index) ?? 0) * 85
      this.picture[index * 4 + 3] = 255
    }
    for (const one of planet.buildings) if (one.kind === 'street' || one.kind === 'gate') this.picture[cell(one.x, one.y) * 4 + 1] = 255
    this.texture.needsUpdate = true
  }

  dispose(): void {
    this.texture.dispose()
    for (const mesh of [this.sheet, this.deep, this.cliff]) {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }
  }
}
