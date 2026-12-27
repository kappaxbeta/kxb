import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { between, seeded } from '../track'
import { neon } from './neon'
import { scrap, type MakePiece } from './stage'

/** What stands on the grid under the road: palms, pillars, pyramids and balls, and the light that holds the road up. */

function palm(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.5, 4, 0], [1.5, 8, 0.2], [3, 11.5, 0.2]].map(([x, y, z]) => new THREE.Vector3(x, y, z)))
  parts.push(new THREE.TubeGeometry(curve, 8, 0.28, 5))
  for (let index = 0; index < 8; index += 1) {
    const turn = (index / 8) * Math.PI * 2
    const leaf = new THREE.PlaneGeometry(5.4, 1.1, 5, 1).translate(2.7, 0, 0)
    const at = leaf.getAttribute('position')
    for (let n = 0; n < at.count; n += 1) {
      const out = at.getX(n) / 5.4
      // Out, up a little, then hanging; and folded along the middle.
      at.setY(n, at.getY(n) * (1 - out * 0.75))
      at.setZ(n, Math.sin(out * 2.3) * 1.3 - out * out * 3.1 - Math.abs(at.getY(n)) * 0.6)
    }
    leaf.rotateX(-Math.PI / 2).rotateY(turn).translate(3, 11.5, 0.2)
    leaf.computeVertexNormals()
    parts.push(leaf)
  }
  return mergeGeometries(parts.map((part) => part.toNonIndexed()))
}

const pillar = () =>
  mergeGeometries([
    new THREE.CylinderGeometry(1.3, 1.5, 13, 10).translate(0, 7.5, 0),
    new THREE.BoxGeometry(4, 1, 4).translate(0, 0.5, 0),
    new THREE.BoxGeometry(4, 1, 4).translate(0, 14.5, 0),
  ])

export const makeScenery: MakePiece = ({ mood, road, seed }) => {
  const object = new THREE.Group()
  const random = seeded(seed + 9001)
  const clearOf = (x: number, z: number, room: number) =>
    road.at.every((p, index) => index % 5 !== 0 || Math.hypot(p[0] - x, p[2] - z) > room)

  const kinds: { make: () => THREE.BufferGeometry; many: number; room: number; size: [number, number]; material: THREE.Material }[] = [
    { make: palm, many: 110, room: 17, size: [0.9, 1.7], material: neon(mood, mood.right, mood.left, { tall: 12, solid: 0.32 }) },
    { make: pillar, many: 26, room: 19, size: [0.8, 1.6], material: neon(mood, mood.left, mood.sunTop, { tall: 15, solid: 0.08 }) },
    { make: () => new THREE.ConeGeometry(17, 20, 4).translate(0, 10, 0).toNonIndexed(), many: 14, room: 38, size: [0.7, 2], material: neon(mood, mood.grid, mood.sunTop, { tall: 20, solid: 0.12 }) },
    { make: () => new THREE.SphereGeometry(5, 24, 16).translate(0, 6, 0), many: 14, room: 24, size: [0.6, 1.8], material: neon(mood, mood.sunLow, mood.right, { tall: 11, solid: 0.1 }) },
  ]
  const matrix = new THREE.Matrix4()
  const turned = new THREE.Quaternion()
  const upright = new THREE.Vector3(0, 1, 0)
  for (const { make, many, room, size, material } of kinds) {
    const geometry = make()
    geometry.computeVertexNormals()
    const mesh = new THREE.InstancedMesh(geometry, material, many)
    let placed = 0
    for (let tries = 0; tries < many * 6 && placed < many; tries += 1) {
      const by = road.at[Math.floor(random() * road.count)]
      const angle = random() * Math.PI * 2
      const off = room + random() * 85
      const x = by[0] + Math.cos(angle) * off
      const z = by[2] + Math.sin(angle) * off
      if (!clearOf(x, z, room)) continue
      const big = between(random, ...size)
      turned.setFromAxisAngle(upright, random() * Math.PI * 2)
      mesh.setMatrixAt(placed, matrix.compose(new THREE.Vector3(x, 0, z), turned, new THREE.Vector3(big, big, big)))
      placed += 1
    }
    mesh.count = placed
    mesh.frustumCulled = false
    object.add(mesh)
  }

  // Beams from the grid to the underside, wherever there is no other road on the way.
  const beam = new THREE.CylinderGeometry(0.35, 0.9, 1, 6, 1, true).translate(0, 0.5, 0)
  const light = new THREE.MeshBasicMaterial({ color: mood.grid, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  const beams = new THREE.InstancedMesh(beam, light, Math.ceil(road.count / 14))
  let count = 0
  for (let index = 7; index < road.count; index += 14) {
    const [x, y, z] = road.at[index]
    if (road.stunt[index] || road.up[index][1] < 0.85) continue
    if (road.at.some((p) => p[1] < y - 5 && Math.hypot(p[0] - x, p[2] - z) < 11)) continue
    beams.setMatrixAt(count, matrix.makeScale(1, y - 0.6, 1).setPosition(x, 0, z))
    count += 1
  }
  beams.count = count
  beams.frustumCulled = false
  object.add(beams)
  return { object, dispose: () => scrap(object) }
}
