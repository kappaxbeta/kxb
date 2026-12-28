import * as THREE from 'three'
import { called } from '../german'
import type { WeaponKind } from '../rules'
import { boosted, SOFT, WEAPONS, type Fighter } from '../rules'
import { glow, light } from './glow'
import { makeNametag } from './nametag'
import { THINGS, time } from './palette'
import { GUNS, makeHeart } from './shapes'
import { free } from './stage'

/**
 * Somebody else, as you see them.
 *
 * A hovering suit: helmet, chest, shoulders, and a skirt with a jet under it
 * instead of legs - eight updates a second is plenty to say where a body is
 * and nowhere near enough to say what its knees are doing. The gun in its
 * hands is the gun it will shoot you with, a shield is a bubble, an overdrive
 * is on fire, and anybody the island feels sorry for has a heart over them.
 */

export type Figure = {
  object: THREE.Group
  update(fighter: Fighter, now: number, dt: number, muzzle: boolean, stung: boolean): void
  dispose(): void
}

export function makeFigure(hex: string): Figure {
  const object = new THREE.Group()
  const lean = new THREE.Group()
  const skin = glow(hex)
  const dark = glow(hex, { fill: 0.12, rim: 0.7 })
  const hot = light(hex, 1.6)
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, to: THREE.Object3D = lean) => {
    const mesh = new THREE.Mesh(geometry, material)
    to.add(mesh)
    return mesh
  }

  add(new THREE.CylinderGeometry(0.34, 0.24, 0.5, 8).translate(0, 1.14, 0).scale(1, 1, 0.78), skin)
  add(new THREE.CylinderGeometry(0.25, 0.09, 0.62, 8).translate(0, 0.58, 0), dark)
  for (const side of [-1, 1]) {
    add(new THREE.IcosahedronGeometry(0.16, 1).translate(side * 0.41, 1.3, 0), skin)
    add(new THREE.CapsuleGeometry(0.065, 0.32, 3, 6).rotateX(0.95).translate(side * 0.38, 1.1, -0.16), dark)
  }
  add(new THREE.BoxGeometry(0.36, 0.05, 0.04).translate(0, 1.2, -0.262), hot)
  const pack = add(new THREE.BoxGeometry(0.34, 0.36, 0.16).translate(0, 1.18, 0.3), dark)

  const head = new THREE.Group()
  head.position.y = 1.62
  add(new THREE.IcosahedronGeometry(0.235, 2).scale(1, 1.08, 1.05), skin, head)
  add(new THREE.BoxGeometry(0.33, 0.1, 0.12).translate(0, 0.015, -0.185), light(hex, 2.1), head)
  lean.add(head)

  const jet = add(new THREE.ConeGeometry(0.15, 0.6, 8, 1, true).rotateX(Math.PI).translate(0, 0, 0), light(hex, 1.5, 0.55))
  jet.position.y = 0.12

  const hands = new THREE.Group()
  hands.position.set(0.24, 1.22, -0.3)
  const guns = Object.fromEntries(
    WEAPONS.map((kind) => {
      const gun = new THREE.Group()
      const { body, lit } = GUNS[kind]()
      const lamp = light(THINGS[kind], 1.5)
      for (const part of body) add(part, dark, gun)
      for (const part of lit) add(part, lamp, gun)
      gun.scale.setScalar(0.8)
      gun.visible = false
      hands.add(gun)
      return [kind, gun]
    }),
  ) as Record<WeaponKind, THREE.Group>
  const flash = add(new THREE.OctahedronGeometry(0.2).scale(1, 1, 1.9), light('#ffffff', 2.4), hands)
  flash.position.set(0, 0.02, -1.02)
  lean.add(hands)

  const bubble = add(new THREE.IcosahedronGeometry(0.98, 3).scale(0.82, 1.12, 0.82).translate(0, 1.02, 0), glow(THINGS.shield, { fill: 0.02, rim: 0.9, fade: 0.34 }), object)
  const fire = add(new THREE.IcosahedronGeometry(0.8, 1).scale(0.8, 1.25, 0.8).translate(0, 1.05, 0), glow(THINGS.overdrive, { fill: 0.05, rim: 1.6, fade: 0.36 }), object)
  const sorry = add(makeHeart(), light(THINGS.heart, 1.2), object)
  sorry.position.y = 2.9
  sorry.scale.setScalar(0.5)
  const tag = makeNametag(hex)
  object.add(lean, tag.object)

  let shine = 0
  let stung = 0
  return {
    object,
    update(fighter, now, dt, muzzle, hurt) {
      const { body } = fighter
      object.visible = fighter.alive
      object.position.set(body.x, body.y, body.z)
      lean.rotation.y = fighter.yaw
      // Leans the way it is going, from the hips, like anything on a jet.
      const sin = Math.sin(fighter.yaw)
      const cos = Math.cos(fighter.yaw)
      const ahead = -sin * body.vx - cos * body.vz
      const aside = cos * body.vx - sin * body.vz
      const ease = Math.min(1, dt * 9)
      lean.rotation.x += (-ahead * 0.032 - lean.rotation.x) * ease
      lean.rotation.z += (-aside * 0.036 - lean.rotation.z) * ease
      lean.position.y = 0.1 + Math.sin(time.value * 3.2 + body.x) * 0.045
      head.rotation.x = fighter.pitch * 0.7
      hands.rotation.x = fighter.pitch
      for (const kind of WEAPONS) guns[kind].visible = fighter.holding === kind
      shine = muzzle ? 1 : Math.max(0, shine - dt * 14)
      flash.visible = shine > 0.05
      flash.scale.setScalar(0.5 + shine)
      stung = hurt ? 1 : Math.max(0, stung - dt * 7)
      skin.uniforms.uFlash.value = stung
      const push = body.grounded ? 1 : 1.9
      jet.scale.set(1, push * (0.85 + 0.15 * Math.sin(time.value * 41 + body.z)), 1)
      pack.scale.x = boosted(fighter, 'wings', now) ? 2.3 : 1
      bubble.visible = fighter.shield > 0 || now < fighter.safeUntil
      fire.visible = boosted(fighter, 'overdrive', now)
      fire.rotation.y = time.value * 5
      sorry.visible = fighter.pity >= SOFT
      sorry.rotation.y = time.value * 1.8
      tag.show(called(fighter.name, fighter.isBot), fighter.health, fighter.shield)
    },
    dispose: () => {
      free(object)
      tag.object.material.map?.dispose()
    },
  }
}
