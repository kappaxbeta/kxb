import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { spotAt } from '../track'
import { neon } from './neon'
import { scrap, stand, type MakePiece } from './stage'

/**
 * Things you drive through: triangles over the ordinary road, and a tunnel of
 * hoops round every looping and corkscrew. They are how fast it feels - a road
 * across an empty plain has nothing going past.
 */

const bar = (from: [number, number], to: [number, number], thick: number): THREE.BufferGeometry => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const geometry = new THREE.CylinderGeometry(thick, thick, long, 6)
  geometry.rotateZ(Math.atan2(to[1] - from[1], to[0] - from[0]) - Math.PI / 2)
  return geometry.translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0)
}

const frame = (corners: [number, number][], thick: number): THREE.BufferGeometry =>
  mergeGeometries(corners.map((corner, index) => bar(corner, corners[(index + 1) % corners.length], thick)))

export const makeGates: MakePiece = ({ mood, road, width }) => {
  const object = new THREE.Group()
  const wide = width / 2 + 1.6
  const matrix = new THREE.Matrix4()

  const plain: number[] = []
  const wild: number[] = []
  let last = -60
  for (let index = 0; index < road.count; index += 1) {
    const s = index * road.step
    if (road.stunt[index]) {
      if (index % 9 === 0) wild.push(s)
      last = s
    } else if (s - last > 76 && !road.stunt[(index + 20) % road.count]) {
      plain.push(s)
      last = s
    }
  }

  const put = (geometry: THREE.BufferGeometry, material: THREE.Material, places: number[], lift = 0) => {
    const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, places.length))
    mesh.count = places.length
    places.forEach((s, index) => mesh.setMatrixAt(index, stand(matrix, spotAt(road, s, 0, lift))))
    mesh.frustumCulled = false
    object.add(mesh)
  }
  const triangle = frame([[-wide - 3, -0.8], [wide + 3, -0.8], [0, 13.5]], 0.16)
  put(triangle, neon(mood, mood.left, mood.right, { tall: 13 }), plain.filter((_, index) => index % 2 === 0))
  const arch = frame([[-wide, -0.8], [wide, -0.8], [wide + 1.4, 6.6], [wide - 2.4, 9.4], [-wide + 2.4, 9.4], [-wide - 1.4, 6.6]], 0.14)
  put(arch, neon(mood, mood.right, mood.sunTop, { tall: 9.4 }), plain.filter((_, index) => index % 2 === 1))
  // Hoops stay under the inside of the looping, so they are slices of one rather than whole.
  const hoop = new THREE.TorusGeometry(wide + 0.4, 0.13, 6, 40, Math.PI)
  put(hoop, neon(mood, mood.sunLow, mood.sunTop, { tall: wide }), wild, -0.4)

  // The banner over the line.
  const banner = frame([[-wide, 7], [wide, 7], [wide, 9.5], [-wide, 9.5]], 0.2)
  put(banner, neon(mood, mood.sunLow, mood.sunTop, { tall: 9.5 }), [1.6])
  const posts = mergeGeometries([bar([-wide, -0.8], [-wide, 9.5], 0.26), bar([wide, -0.8], [wide, 9.5], 0.26)])
  put(posts, neon(mood, mood.left, mood.right, { tall: 9.5 }), [1.6])
  return { object, dispose: () => scrap(object) }
}
