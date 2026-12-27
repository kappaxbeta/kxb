import * as THREE from 'three'
import { castIsland, heightAt } from '../world'
import { ARSENAL, boosted, eyesOf } from '../rules'
import { mine } from '../net'
import { time } from './palette'
import type { Stage } from './stage'

/**
 * Where you are looking from.
 *
 * Your eyes, while you have them. Dead, you drift up and back from where you
 * fell and turn to look at whoever did it, which is most of what you want to
 * know. From the cover, a slow walk round the island at the height of its
 * hills, while the bots get on with it.
 */

const FIELD = 80
const ZOOMED = 34

/** Reads the frame's cues for anything the camera should feel. Run before the pictures are. */
export function feel(stage: Stage, dt: number): void {
  const { match, me } = stage.session
  const you = mine(stage.session)
  stage.trauma = Math.max(0, stage.trauma - dt * 1.7)
  stage.kick = Math.max(0, stage.kick - dt * (4 + stage.kick * 7))
  stage.sting = Math.max(0, stage.sting - dt * 1.8)
  if (!you) return
  const shake = (amount: number) => {
    stage.trauma = Math.min(1, stage.trauma + amount)
  }
  for (const cue of stage.cues) {
    if ((cue.type === 'shot' || cue.type === 'lob') && cue.by === me.id) {
      const { kick } = ARSENAL[cue.type === 'lob' ? 'lobber' : cue.weapon]
      stage.kick = Math.min(1, Math.max(stage.kick, kick))
      shake(kick * 0.16)
    } else if (cue.type === 'hurt' && cue.to === me.id) {
      shake(0.12 + cue.amount * 0.005)
      stage.sting = Math.min(1, stage.sting + 0.25 + cue.amount * 0.012)
    } else if (cue.type === 'blast') {
      const near = Math.hypot(cue.at.x - you.body.x, cue.at.z - you.body.z)
      shake(Math.max(0, 0.75 - near * 0.035))
    } else if (cue.type === 'died' && cue.who === me.id) shake(0.8)
    else if (cue.type === 'step' && cue.who === me.id && cue.what === 'land') shake(0.12)
  }
  if (match.phase === 'over') stage.zoom = 0
}

const goal = new THREE.Vector3()
const look = new THREE.Vector3()
const way = new THREE.Vector3()
const turned = new THREE.Quaternion()
const helper = new THREE.Object3D()

export function aimCamera(stage: Stage, camera: THREE.PerspectiveCamera, dt: number): void {
  const { session } = stage
  const { match } = session
  const you = mine(session)
  let field = FIELD

  if (stage.eyes && you?.alive && match.phase !== 'over') {
    const eyes = eyesOf(you)
    camera.position.set(eyes.x, eyes.y, eyes.z)
    camera.rotation.set(you.pitch + stage.kick * 0.022, you.yaw, 0, 'YXZ')
    const aside = Math.cos(you.yaw) * you.body.vx - Math.sin(you.yaw) * you.body.vz
    camera.rotateZ(-aside * 0.0022)
    field = FIELD + (ZOOMED - FIELD) * stage.zoom + (boosted(you, 'haste', match.now) ? 9 * (1 - stage.zoom) : 0)
  } else if (stage.eyes && you) {
    const { body } = you
    const killer = you.hurtBy ? match.fighters.get(you.hurtBy) : undefined
    if (match.phase === 'over') {
      const winner = match.winner ? match.fighters.get(match.winner) : undefined
      const star = winner ?? you
      const turn = time.value * 0.35
      goal.set(star.body.x + Math.cos(turn) * 5.5, star.body.y + 2.6, star.body.z + Math.sin(turn) * 5.5)
      look.set(star.body.x, star.body.y + 1.1, star.body.z)
    } else {
      way.set(body.x - (killer?.body.x ?? 0), 0, body.z - (killer?.body.z ?? 0)).normalize()
      goal.set(body.x + way.x * 5, body.y + 3.4, body.z + way.z * 5)
      look.set(killer?.body.x ?? body.x, (killer?.body.y ?? body.y) + 1, killer?.body.z ?? body.z)
    }
    keepClear(stage, look)
    glide(camera, dt, 4)
  } else {
    const turn = time.value * 0.075
    const { ground } = match.island
    goal.set(Math.cos(turn) * 33, ground.high + 8, Math.sin(turn) * 33)
    look.set(0, (ground.low + ground.high) / 2 - 2, 0)
    field = 58
    glide(camera, dt, 3)
  }

  const shake = stage.trauma * stage.trauma
  if (shake > 0.0005) {
    const t = time.value * 34
    camera.rotateX(Math.sin(t * 1.1) * shake * 0.035)
    camera.rotateY(Math.sin(t * 0.9 + 2) * shake * 0.035)
    camera.rotateZ(Math.sin(t * 1.3 + 4) * shake * 0.05)
  }
  const next = camera.fov + (field - camera.fov) * Math.min(1, dt * 13)
  if (Math.abs(next - camera.fov) > 0.01) {
    camera.fov = next
    camera.updateProjectionMatrix()
  }
}

/** Never inside a hill, and never with one in the way of what it is looking at. */
function keepClear(stage: Stage, from: THREE.Vector3): void {
  const { island } = stage.session.match
  way.copy(goal).sub(from)
  const far = way.length()
  if (far > 0.1 && far < 12) {
    way.divideScalar(far)
    const free = castIsland(island, from, way, far)
    if (free < far) goal.copy(from).addScaledVector(way, Math.max(1.5, free - 0.4))
  }
  goal.y = Math.max(goal.y, heightAt(island.ground, goal.x, goal.z) + 0.8)
}

function glide(camera: THREE.PerspectiveCamera, dt: number, speed: number): void {
  const ease = 1 - Math.exp(-dt * speed)
  camera.position.lerp(goal, camera.position.distanceTo(goal) > 90 ? 1 : ease)
  helper.position.copy(camera.position)
  // Object3D looks down +z and a camera down -z, so the helper looks away from the target.
  helper.lookAt(camera.position.x * 2 - look.x, camera.position.y * 2 - look.y, camera.position.z * 2 - look.z)
  turned.copy(helper.quaternion)
  camera.quaternion.slerp(turned, ease)
}
