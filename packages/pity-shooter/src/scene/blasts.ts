import * as THREE from 'three'
import { THINGS } from './palette'
import { free, type Piece } from './stage'

/** Lobs in the air, and what they turn into: a shell of light, a flat ring, gone in half a second. */

const LOBS = 24
const BLASTS = 6

export function makeBlasts(): Piece {
  const object = new THREE.Group()
  const shot = new THREE.IcosahedronGeometry(0.19, 1)
  const calm = new THREE.MeshBasicMaterial({ color: new THREE.Color(THINGS.lobber).multiplyScalar(1.8), toneMapped: false })
  const angry = new THREE.MeshBasicMaterial({ color: new THREE.Color(THINGS.overdrive).multiplyScalar(2), toneMapped: false })
  const lobs = Array.from({ length: LOBS }, () => {
    const mesh = new THREE.Mesh(shot, calm)
    mesh.visible = false
    object.add(mesh)
    return mesh
  })
  const shell = new THREE.IcosahedronGeometry(1, 3)
  const hoop = new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2)
  const blasts = Array.from({ length: BLASTS }, () => {
    const soft = () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    const ball = new THREE.Mesh(shell, soft())
    const ring = new THREE.Mesh(hoop, soft())
    const group = new THREE.Group()
    group.add(ball, ring)
    group.visible = false
    object.add(group)
    return { group, ball, ring, age: 9, ink: new THREE.Color() }
  })
  let next = 0

  return {
    object,
    update(stage, dt) {
      const flying = stage.session.match.lobs
      lobs.forEach((mesh, index) => {
        const lob = flying[index]
        mesh.visible = lob !== undefined
        if (!lob) return
        mesh.material = lob.strong ? angry : calm
        mesh.position.set(lob.at.x, lob.at.y, lob.at.z)
        mesh.scale.setScalar(1 + 0.25 * Math.sin(lob.age * 40))
      })
      for (const cue of stage.cues) {
        if (cue.type !== 'blast') continue
        const blast = blasts[next]
        next = (next + 1) % BLASTS
        blast.age = 0
        blast.ink.set(cue.strong ? THINGS.overdrive : THINGS.lobber)
        blast.group.position.set(cue.at.x, cue.at.y + 0.1, cue.at.z)
      }
      for (const blast of blasts) {
        blast.age += dt / 0.55
        blast.group.visible = blast.age < 1
        if (!blast.group.visible) continue
        const out = 1 - (1 - blast.age) ** 3
        const left = (1 - blast.age) ** 2
        blast.ball.scale.setScalar(0.4 + out * 3.4)
        ;(blast.ball.material as THREE.MeshBasicMaterial).color.copy(blast.ink).multiplyScalar(left * 0.75)
        blast.ring.scale.setScalar(0.6 + out * 6.4)
        ;(blast.ring.material as THREE.MeshBasicMaterial).color.copy(blast.ink).multiplyScalar(left * 1.6)
      }
    },
    dispose: () => {
      free(object)
      calm.dispose()
      angry.dispose()
    },
  }
}
