import * as THREE from 'three'
import { called } from '../german'
import { sparkOf } from '../race'
import { spotAt } from '../track'
import { makeBody, makeShapes, type Body } from './body'
import { nametag } from './nametag'
import { paintOf, time } from './palette'
import { shown, stand, visibleCars, type MakePiece } from './stage'

/** Every car, standing where the race says it is and showing what state it is in. */

type Shown = { body: Body; hop: number; roll: number; name: string; slot: number; tag: THREE.Sprite | null; spun: number }

const FLAME = [new THREE.Color('#ffd84a'), new THREE.Color('#ff7a2e'), new THREE.Color('#ff3fd0')]

export const makeCars: MakePiece = ({ mood, road }) => {
  const object = new THREE.Group()
  const shapes = makeShapes()
  const bodies = new Map<string, Shown>()
  const rainbow = new THREE.Color()

  const remove = (id: string) => {
    const gone = bodies.get(id)
    if (!gone) return
    object.remove(gone.body.object)
    gone.body.dispose()
    gone.tag?.material.map?.dispose()
    gone.tag?.material.dispose()
    bodies.delete(id)
  }

  return {
    object,
    update(stage, race, dt, camera) {
      const cars = visibleCars(race)
      const session = shown(stage)
      for (const id of [...bodies.keys()]) if (!cars.some((car) => car.id === id)) remove(id)

      for (const cue of stage.cues) {
        const body = 'who' in cue ? bodies.get(cue.who) : undefined
        if (body && cue.type === 'hop') body.hop = 1
      }

      for (const car of cars) {
        let one = bodies.get(car.id)
        // The same id can come back in another colour, in the next race.
        if (one && (one.slot !== car.slot || one.name !== car.name)) {
          remove(car.id)
          one = undefined
        }
        if (!one) {
          const body = makeBody(shapes, mood, paintOf(car.slot))
          body.object.matrixAutoUpdate = false
          const tag = car.bot || car.id === session.me.id ? null : nametag(called(car.name), paintOf(car.slot))
          if (tag) body.object.add(tag)
          one = { body, hop: 0, roll: 0, name: car.name, slot: car.slot, tag, spun: 0 }
          bodies.set(car.id, one)
          object.add(body.object)
        }
        const { body } = one
        const spot = spotAt(road, car.s, car.x, 0.02)
        stand(body.object.matrix, spot, car.nose)
        body.object.matrixWorldNeedsUpdate = true
        const away = camera.position.distanceTo(new THREE.Vector3(...spot.at))
        // The cover's camera swings through the pack; nobody wants to see the inside of a door.
        body.object.visible = away < 420 && (stage.driving || away > 4.2)

        one.hop = Math.max(0, one.hop - dt * 4.5)
        one.roll += (car.speed * dt) / 0.42
        one.spun = car.spin > 0 ? (1.15 - car.spin) / 1.15 : 0
        const { tub } = body
        tub.position.y = Math.sin(one.hop * Math.PI) * 0.5 + Math.sin(time.value * 31 + car.slot) * 0.008
        // Into the slide with the nose, out of the bend with the body.
        tub.rotation.set(car.boost > 0 ? -0.045 : 0, -car.lean + one.spun * one.spun * (3 - 2 * one.spun) * Math.PI * 4, car.lean * 0.16)
        body.wheels.forEach((wheel, index) => {
          wheel.rotation.set(one.roll, index < 2 ? -car.wheel.steer * 0.35 : 0, 0, 'YXZ')
        })

        const hot = car.boost > 0 || car.star > 0
        const spark = car.sliding !== 0 ? sparkOf(car.charge) : 0
        body.flames.forEach((flame, index) => {
          flame.visible = hot
          const long = 1.5 + Math.sin(time.value * 57 + index * 2) * 0.45 + Math.min(1, car.boost) * 1.1
          flame.scale.set(1.2, 1.2, long)
        })
        const fire = (body.flames[0].material as THREE.MeshBasicMaterial).color
        fire.copy(FLAME[hot ? 1 : 0]).multiplyScalar(1.6)
        body.bubble.visible = car.shield
        body.paint.uniforms.uStar.value = car.star > 0 ? 1 : 0
        body.paint.uniforms.uDazed.value = car.dazed > 0 ? 1 : 0

        const glow = body.glow.uniforms.uPaint.value as THREE.Color
        if (car.star > 0) glow.copy(rainbow.setHSL((time.value * 0.9) % 1, 1, 0.55, THREE.SRGBColorSpace))
        else if (spark > 0) glow.copy(FLAME[spark])
        else glow.set(paintOf(car.slot))
        body.glow.uniforms.uPower.value = car.dazed > 0 ? 0.1 : hot || spark ? 0.6 : 0.3
        // Hit a moment ago and not hittable yet: it blinks, as is traditional.
        body.trim.visible = !(car.safe > 0 && car.spin <= 0) || Math.sin(time.value * 34) > 0
        body.tail.color.set(car.wheel.brake ? '#ff8a9a' : '#ff2348')
        if (one.tag) one.tag.visible = away < 110
      }
    },
    dispose() {
      for (const id of [...bodies.keys()]) remove(id)
      for (const shape of Object.values(shapes)) shape.dispose()
    },
  }
}
