import * as THREE from 'three'
import { MOST_CARS } from '../race'
import { spotAt } from '../track'
import { paintOf } from './palette'
import { visibleCars, type MakePiece } from './stage'

/**
 * Two ribbons of tail light behind every car.
 *
 * They are drawn along the road rather than remembered as places, so a trail
 * bends with a looping exactly as the car did.
 */
const LONG = 22
const EVERY = 1 / 40

type Past = { s: number; x: number; hot: number }

export const makeTrails: MakePiece = ({ road }) => {
  const most = MOST_CARS + 4
  const per = LONG * 2 * 2
  const at = new Float32Array(most * per * 3)
  const tint = new Float32Array(most * per * 3)
  const index: number[] = []
  for (let strip = 0; strip < most * 2; strip += 1) {
    for (let n = 1; n < LONG; n += 1) {
      const b = strip * LONG * 2 + n * 2
      index.push(b - 2, b - 1, b, b, b - 1, b + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('color', new THREE.BufferAttribute(tint, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setIndex(index)
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  const object = new THREE.Mesh(geometry, material)
  object.frustumCulled = false

  const pasts = new Map<string, Past[]>()
  const paint = new THREE.Color()
  let since = 0
  return {
    object,
    update(_stage, race, dt) {
      since += dt
      const mark = since >= EVERY
      if (mark) since = 0
      const cars = visibleCars(race).slice(0, most)
      for (const id of pasts.keys()) if (!race.cars.has(id)) pasts.delete(id)
      cars.forEach((car, slot) => {
        const now: Past = { s: car.s, x: car.x, hot: car.boost > 0 || car.star > 0 ? 1 : 0 }
        let past = pasts.get(car.id)
        if (!past || Math.abs(past[0].s - car.s) > 40) pasts.set(car.id, (past = Array.from({ length: LONG }, () => now)))
        if (mark) {
          past.unshift(now)
          past.length = LONG
        }
        past[0] = now
        paint.set(paintOf(car.slot))
        past.forEach((one, n) => {
          const spot = spotAt(road, one.s - 2.1, one.x, 0.62)
          const fade = (1 - n / (LONG - 1)) ** 1.6 * Math.min(1, car.speed / 45) * (0.2 + one.hot * 0.4)
          for (const side of [0, 1]) {
            const middle = side === 0 ? -0.72 : 0.72
            for (const end of [0, 1]) {
              const wide = middle + (end - 0.5) * (0.12 + one.hot * 0.16)
              const v = ((slot * 2 + side) * LONG * 2 + n * 2 + end) * 3
              for (const axis of [0, 1, 2] as const) at[v + axis] = spot.at[axis] + spot.right[axis] * wide
              tint[v] = paint.r * fade
              tint[v + 1] = paint.g * fade
              tint[v + 2] = paint.b * fade
            }
          }
        })
      })
      geometry.setDrawRange(0, cars.length * 2 * (LONG - 1) * 6)
      geometry.attributes.position.needsUpdate = true
      geometry.attributes.color.needsUpdate = true
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
