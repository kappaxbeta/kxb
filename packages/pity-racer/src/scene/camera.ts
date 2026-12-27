import * as THREE from 'three'
import { myCar } from '../net'
import { ranked, type Car, type Race } from '../race'
import { spotAt, type Course } from '../track'
import { time } from './palette'
import { shown, type Stage } from './stage'

/**
 * The camera: on the road behind the car, with the road's idea of up.
 *
 * Because it follows the road rather than the car's position in the world, a
 * looping needs nothing special here either - the horizon goes round and the
 * car stays put. It lags sideways, so that the car moves on the screen when it
 * is steered.
 */

export type Rig = { x: number; nose: number; back: number; fov: number; cut: number; who: string | null; angle: number }
export const newRig = (): Rig => ({ x: 0, nose: 0, back: 7.4, fov: 64, cut: 0, who: null, angle: 0 })

const at = new THREE.Vector3()
const look = new THREE.Vector3()
const up = new THREE.Vector3()

export function feel(stage: Stage, dt: number): void {
  stage.shake = Math.max(0, stage.shake - dt * 2.4)
  stage.sting = Math.max(0, stage.sting - dt * 1.5)
  const me = stage.driving ? stage.session.me.id : null
  for (const cue of stage.cues) {
    if (!('who' in cue) || cue.who !== me) {
      if (cue.type === 'storm' && cue.by !== me && stage.driving) stage.sting = Math.max(stage.sting, 0.6)
      continue
    }
    if (cue.type === 'hit') {
      stage.shake = 1
      stage.sting = cue.blocked ? 0.3 : 1
    } else if (cue.type === 'bump') stage.shake = Math.max(stage.shake, 0.15 + cue.hard * 0.5)
    else if (cue.type === 'boost') stage.shake = Math.max(stage.shake, 0.22)
  }
}

export function aimCamera(stage: Stage, race: Race, rig: Rig, camera: THREE.PerspectiveCamera, dt: number): void {
  const mine = stage.driving ? myCar(stage.session) : null
  if (mine && mine.known && mine.finished === null) return chase(stage, race.course, rig, camera, mine, dt)
  film(stage, race, rig, camera, mine, dt)
}

function chase(stage: Stage, course: Course, rig: Rig, camera: THREE.PerspectiveCamera, car: Car, dt: number): void {
  const { road } = course
  if (rig.who !== car.id) Object.assign(rig, { who: car.id, x: car.x, nose: 0, back: 7.4 })
  const quick = Math.min(1, dt * 7)
  rig.x += (car.x * 0.9 - rig.x) * quick
  rig.nose += (car.nose - rig.nose) * Math.min(1, dt * 4)
  const hot = car.boost > 0 || car.star > 0
  rig.back += ((hot ? 8.7 : 7.2) - rig.back) * Math.min(1, dt * 4)
  // A phone held upright sees too little of the road through the same lens.
  const tall = Math.max(0, 1 - camera.aspect) * 26
  rig.fov += (62 + tall + car.speed * 0.17 + (hot ? 8 : 0) - rig.fov) * Math.min(1, dt * 4)

  const way = stage.back ? -1 : 1
  const eye = spotAt(road, car.s - rig.back * way, rig.x - Math.sin(rig.nose) * 2.2 * way, 3.15)
  const aim = spotAt(road, car.s + 11 * way, rig.x + (car.x - rig.x) * 0.5 + Math.sin(rig.nose) * 2.6, 1.25)
  settle(stage, camera, eye.at, aim.at, spotAt(road, car.s - 1).up, rig.fov, dt)
}

/** On the cover, and after the line: round a car, a different one or a different side every few seconds. */
function film(stage: Stage, race: Race, rig: Rig, camera: THREE.PerspectiveCamera, mine: Car | null, dt: number): void {
  const { road } = race.course
  rig.cut -= dt
  const cars = ranked(race).filter((car) => car.known)
  if (cars.length === 0) {
    const spot = spotAt(road, time.value * 34, 0, 5.5)
    settle(stage, camera, spot.at, spotAt(road, time.value * 34 + 24, 0, 2).at, spot.up, 66, dt)
    return
  }
  if (rig.cut <= 0 || !race.cars.has(rig.who ?? '')) {
    rig.cut = 7
    rig.who = (mine ?? cars[Math.floor(Math.random() * Math.min(3, cars.length))]).id
    rig.angle = Math.random() * Math.PI * 2
  }
  const car = race.cars.get(rig.who ?? '') ?? cars[0]
  rig.angle += dt * 0.22
  rig.x += (car.x - rig.x) * Math.min(1, dt * 5)
  const eye = spotAt(road, car.s - Math.cos(rig.angle) * 11, rig.x * 0.6 + Math.sin(rig.angle) * 6.6, 2.4 + Math.cos(rig.angle * 0.7) * 1.1)
  settle(stage, camera, eye.at, spotAt(road, car.s + 1.5, rig.x, 0.9).at, eye.up, 58 + Math.max(0, 1 - camera.aspect) * 20, dt)
}

function settle(
  stage: Stage,
  camera: THREE.PerspectiveCamera,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  lift: readonly [number, number, number],
  fov: number,
  dt: number,
): void {
  at.set(...from)
  look.set(...to)
  up.set(...lift)
  const jolt = stage.shake * stage.shake * 0.35
  if (jolt > 0.001) {
    at.x += Math.sin(time.value * 71) * jolt
    at.y += Math.sin(time.value * 83 + 1) * jolt
    at.z += Math.sin(time.value * 67 + 2) * jolt
  }
  camera.position.copy(at)
  camera.up.lerp(up, Math.min(1, dt * 14)).normalize()
  camera.lookAt(look)
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
}

export const watched = (stage: Stage): Race => shown(stage).race
