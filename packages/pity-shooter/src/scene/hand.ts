import * as THREE from 'three'
import { ARSENAL, boosted, WEAPONS, type WeaponKind } from '../rules'
import { glow, light } from './glow'
import { OWN, THINGS, time } from './palette'
import { GUNS } from './shapes'
import { free, type Piece } from './stage'

/**
 * The gun in your own hand.
 *
 * Hung off the camera a little late: it lags a turn, bobs with a run, sinks as
 * you land and jumps back when it fires. None of that is where the shot goes -
 * shots leave from between your eyes (../rules/combat) - so all of it is free
 * to be as loose as it likes.
 */

/**
 * Keeps a material in front of the whole island without leaving the depth test.
 *
 * The gun is longer than an arm, so standing against a wall puts it inside the
 * wall. Squeezing its depth into the nearest few percent means nothing out
 * there can cover it, while its own parts still cover each other properly.
 */
function inFront<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      /}\s*$/,
      '  gl_Position.z = mix(-gl_Position.w, gl_Position.z, 0.06);\n}',
    )
  }
  return material
}

const REST = new THREE.Vector3(0.2, -0.19, -0.34)

export function makeHand(): Piece {
  const object = new THREE.Group()
  const hold = new THREE.Group()
  object.add(hold)
  const dark = inFront(glow('#2a8aa8', { fill: 0.12, rim: 0.22 }))
  const edge = inFront(new THREE.LineBasicMaterial({ color: OWN, toneMapped: false }))
  const lamps = Object.fromEntries(WEAPONS.map((kind) => [kind, inFront(light(THINGS[kind], 1.5))])) as Record<
    WeaponKind,
    THREE.MeshBasicMaterial
  >
  const guns = Object.fromEntries(
    WEAPONS.map((kind) => {
      const gun = new THREE.Group()
      const { body, lit } = GUNS[kind]()
      for (const part of body) {
        gun.add(new THREE.Mesh(part, dark))
        // Its own outline: this close, a flat face with nothing on it is only a slab.
        gun.add(new THREE.LineSegments(new THREE.EdgesGeometry(part, 40), edge))
      }
      for (const part of lit) gun.add(new THREE.Mesh(part, lamps[kind]))
      hold.add(gun)
      return [kind, gun]
    }),
  ) as Record<WeaponKind, THREE.Group>
  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.11).scale(1, 1, 2), inFront(light('#ffffff', 2.6)))
  flash.position.set(0, 0.03, -1.05)
  hold.add(flash)
  hold.scale.setScalar(0.42)

  let lastYaw = 0
  let lastPitch = 0
  let swayX = 0
  let swayY = 0
  let stride = 0
  let raise = 0
  let holding: WeaponKind = 'blaster'
  let shine = 0

  return {
    object,
    update(stage, dt, camera) {
      const { match, me, playing } = stage.session
      const fighter = match.fighters.get(me.id)
      object.visible = stage.eyes && playing && fighter?.alive === true && match.phase !== 'over'
      if (!fighter || !object.visible) return
      object.position.copy(camera.position)
      object.quaternion.copy(camera.quaternion)

      if (fighter.holding !== holding) {
        holding = fighter.holding
        raise = 1
      }
      raise = Math.max(0, raise - dt * 4.5)
      for (const kind of WEAPONS) guns[kind].visible = kind === holding
      for (const cue of stage.cues) if ((cue.type === 'shot' || cue.type === 'lob') && cue.by === me.id) shine = 1
      shine = Math.max(0, shine - dt * 16)
      flash.visible = shine > 0.05
      flash.scale.setScalar(0.4 + shine * (0.5 + ARSENAL[holding].kick))
      flash.rotation.z = time.value * 90

      const turn = Math.atan2(Math.sin(fighter.yaw - lastYaw), Math.cos(fighter.yaw - lastYaw))
      const ease = Math.min(1, dt * 10)
      swayX += (Math.max(-0.07, Math.min(0.07, turn * 0.5)) - swayX) * ease
      swayY += (Math.max(-0.05, Math.min(0.05, (fighter.pitch - lastPitch) * -0.5)) - swayY) * ease
      lastYaw = fighter.yaw
      lastPitch = fighter.pitch
      const pace = fighter.body.grounded ? Math.hypot(fighter.body.vx, fighter.body.vz) : 0
      stride += dt * pace * 1.35
      const bob = Math.min(1, pace / 8)

      const tuck = 1 - stage.zoom
      hold.position.set(
        // Nearer the middle on a tall narrow screen, or it would be off the side of it.
        REST.x * (0.25 + 0.75 * tuck) * Math.min(1, camera.aspect / 1.35) + swayX + Math.sin(stride) * 0.009 * bob,
        REST.y + swayY - Math.abs(Math.cos(stride)) * 0.011 * bob - raise * 0.24 - fighter.body.vy * 0.002,
        REST.z + stage.kick * 0.13,
      )
      hold.rotation.set(stage.kick * 0.17 - raise * 0.6, 0.045 * tuck, swayX * 1.4)
      const strong = boosted(fighter, 'overdrive', match.now)
      edge.color.set(strong ? THINGS.overdrive : OWN)
    },
    dispose: () => free(object),
  }
}
