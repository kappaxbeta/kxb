import * as THREE from 'three'
import { ITEMS, sparkOf } from '../race'
import { spotAt, type Spot } from '../track'
import { paintOf } from './palette'
import { scrap, visibleCars, type MakePiece } from './stage'

/** Bits flying off: rails, slides, boxes, hits. One pool of points for all of it. */
const MOST = 900

export const makeSparks: MakePiece = ({ road, boxes }) => {
  const at = new Float32Array(MOST * 3)
  const going = new Float32Array(MOST * 3)
  const tint = new Float32Array(MOST * 3)
  const life = new Float32Array(MOST)
  const colour = new THREE.Color()
  let next = 0

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('life', new THREE.BufferAttribute(life, 1).setUsage(THREE.DynamicDrawUsage))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 tint;
      attribute float life;
      varying vec3 vTint;
      void main() {
        vTint = tint * min(1.0, life * 2.5);
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = life > 0.0 ? clamp(150.0 / -eye.z, 1.5, 16.0) * (0.4 + life) : 0.0;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vTint;
      void main() {
        // Four-pointed, like a glint on a car in an advertisement.
        vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
        float glint = max(0.0, 1.0 - p.x * p.y * 14.0) * max(0.0, 1.0 - max(p.x, p.y));
        gl_FragColor = vec4(vTint * glint * 2.2, 1.0);
      }
    `,
  })
  const object = new THREE.Points(geometry, material)
  object.frustumCulled = false

  const burst = (spot: Spot, count: number, hex: string, force: number, carry = 0) => {
    colour.set(hex)
    for (let n = 0; n < count; n += 1) {
      next = (next + 1) % MOST
      const i = next * 3
      const side = (Math.random() - 0.5) * 2 * force
      const up = Math.random() * force
      const on = carry + (Math.random() - 0.5) * force
      for (const axis of [0, 1, 2] as const) {
        at[i + axis] = spot.at[axis]
        going[i + axis] = spot.right[axis] * side + spot.up[axis] * up + spot.ahead[axis] * on
      }
      tint[i] = colour.r
      tint[i + 1] = colour.g
      tint[i + 2] = colour.b
      life[next] = 0.35 + Math.random() * 0.5
    }
  }

  return {
    object,
    update(stage, race, dt) {
      for (const cue of stage.cues) {
        if (cue.type === 'box' && boxes[cue.box]) burst(spotAt(road, boxes[cue.box].s, boxes[cue.box].x, 1.5), 26, '#ffffff', 11, 22)
        const car = 'who' in cue ? race.cars.get(cue.who) : undefined
        if (!car) continue
        const here = (x: number, lift: number) => spotAt(road, car.s, car.x + x, lift)
        if (cue.type === 'bump') burst(here(cue.side, 0.6), Math.round(4 + cue.hard * 14), '#ffe6a0', 8, car.speed * 0.6)
        else if (cue.type === 'hit') burst(here(0, 0.8), 44, cue.blocked ? ITEMS.shield.colour : paintOf(car.slot), 16, car.speed * 0.4)
        else if (cue.type === 'boost') burst(here(0, 0.5), 14, '#ffb45a', 7, car.speed * 0.3)
        else if (cue.type === 'finish') burst(here(0, 2), 80, '#fff2a8', 20, car.speed * 0.8)
      }
      for (const car of visibleCars(race)) {
        if (car.sliding === 0 || Math.random() > dt * 45) continue
        const spark = sparkOf(car.charge)
        const spot = spotAt(road, car.s - 1.7, car.x + car.sliding * 0.9, 0.15)
        burst(spot, spark === 0 ? 1 : 3, ['#cfe8ff', '#ff9a3d', '#ff4fd8'][spark], 4 + spark * 2, car.speed * 0.55)
      }
      for (let n = 0; n < MOST; n += 1) {
        if (life[n] <= 0) continue
        life[n] -= dt
        for (const axis of [0, 1, 2]) at[n * 3 + axis] += going[n * 3 + axis] * dt
        going[n * 3 + 1] -= 9 * dt
      }
      for (const name of ['position', 'tint', 'life']) geometry.attributes[name].needsUpdate = true
    },
    dispose: () => scrap(object),
  }
}
