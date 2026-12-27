import * as THREE from 'three'
import { ITEMS } from '../race'
import { spotAt } from '../track'
import { time } from './palette'
import { scrap, stand, type MakePiece } from './stage'

/** What has been thrown: a hoop that rolls, a dart that hunts, a spiked ball that waits. */
const MOST = 24

export const makeShots: MakePiece = ({ road }) => {
  const object = new THREE.Group()
  const lit = (colour: string) => new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(1.7) })
  const pools = {
    pulse: new THREE.InstancedMesh(new THREE.TorusGeometry(0.85, 0.2, 8, 24), lit(ITEMS.pulse.colour), MOST),
    seeker: new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 2.2, 5).rotateX(Math.PI / 2), lit(ITEMS.seeker.colour), MOST),
    mine: new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.85, 0), new THREE.MeshBasicMaterial({ color: ITEMS.mine.colour, wireframe: true }), MOST),
  }
  const core = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.42, 0), lit('#ffffff'), MOST)
  for (const mesh of [...Object.values(pools), core]) {
    mesh.frustumCulled = false
    mesh.count = 0
    object.add(mesh)
  }
  const matrix = new THREE.Matrix4()
  const turn = new THREE.Matrix4()
  return {
    object,
    update(_stage, race) {
      const used = { pulse: 0, seeker: 0, mine: 0 }
      for (const shot of race.shots) {
        const n = used[shot.kind]
        if (n >= MOST) continue
        used[shot.kind] += 1
        stand(matrix, spotAt(road, shot.s, shot.x, shot.kind === 'mine' ? 0.95 + Math.sin(time.value * 3 + n) * 0.12 : 0.95))
        if (shot.kind === 'mine') turn.makeRotationY(time.value * 2 + n)
        else turn.makeRotationZ(time.value * 14)
        pools[shot.kind].setMatrixAt(n, matrix.multiply(turn))
        if (shot.kind === 'mine') core.setMatrixAt(n, matrix)
      }
      for (const kind of ['pulse', 'seeker', 'mine'] as const) {
        pools[kind].count = used[kind]
        pools[kind].instanceMatrix.needsUpdate = true
      }
      core.count = used.mine
      core.instanceMatrix.needsUpdate = true
    },
    dispose: () => scrap(object),
  }
}
