import * as THREE from 'three'
import { at, inside, landOf, SHORE, WOODS, type Land } from '../village'
import { bendable } from './bend'
import { buildGround, buildWater, WATER_LEVEL } from './ground'
import { forest, make, shadow, shapeOf } from './kit'
import type { Piece, View } from './view'

/**
 * Everything outdoors that nobody can move: the ground, the water, the three
 * houses, the stall, the well, the mill, the bridge, and the woods all round.
 * Built once from the land, which is built once from a number.
 */
const HOUSES = {
  home: { file: 'medieval/buildings/building_home_A_blue.gltf', scale: 3.5 },
  west: { file: 'medieval/buildings/building_home_B_green.gltf', scale: 3.1 },
  east: { file: 'medieval/buildings/building_home_A_red.gltf', scale: 3.5 },
} as const
const BLOCKS = {
  stall: { file: 'medieval/buildings/building_market_yellow.gltf', scale: 2.1 },
  well: { file: 'medieval/buildings/building_well_blue.gltf', scale: 2.4 },
  mill: { file: 'medieval/buildings/building_windmill_red.gltf', scale: 2.8 },
} as const
const ROCKS = ['Rock_1_A', 'Rock_3_A', 'Rock_5_A'] as const
const WOOD_TREES = [forest('Tree_1_A', 1), forest('Tree_2_A', 2), forest('Tree_4_A', 1), forest('Tree_5_A', 2)] as const

export const SCENERY_FILES: readonly string[] = [
  ...Object.values(HOUSES).map((one) => one.file),
  ...Object.values(BLOCKS).map((one) => one.file),
  ...ROCKS.map((rock) => forest(rock)),
  ...WOOD_TREES,
  forest('Bush_3_A'),
  forest('Grass_1_A'),
  'medieval/decoration/waterlily_A.gltf',
  'medieval/decoration/boat.gltf',
]

/** A cheap, repeatable scatter: the woods are the same woods on every visit. */
function scatter(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export class Scenery implements Piece {
  readonly object = new THREE.Group()
  private water: THREE.Mesh
  private ground: THREE.Mesh
  private fan: THREE.Object3D | null = null
  private sway: THREE.Object3D[] = []
  /** The shapes made here, as against the kit's, which are everybody's. */
  private own: THREE.BufferGeometry[] = []

  constructor(seed: number) {
    const land = landOf(seed)
    const random = scatter(seed ^ 0x51ed)
    this.ground = buildGround(land)
    this.water = buildWater(land)
    this.own.push(this.ground.geometry, this.water.geometry)
    this.object.add(this.ground, this.water)

    for (const plot of land.plots) {
      const house = make(HOUSES[plot.id].file, HOUSES[plot.id].scale)
      if (!house) continue
      house.position.set(plot.x + plot.wide / 2, 0, plot.z + plot.deep / 2 - 0.1)
      const dark = shadow(plot.wide + 1.6, plot.deep + 1.4)
      dark.position.set(house.position.x, 0.02, house.position.z + 0.2)
      this.object.add(house, dark)
    }
    for (const block of land.blocks) {
      const [x, z] = [block.x + block.wide / 2, block.z + block.deep / 2]
      if (block.what === 'rock') {
        const rock = make(forest(ROCKS[block.sort % ROCKS.length]), 1.15)
        if (!rock) continue
        rock.position.set(x, block.sort === 1 ? 0.3 : 0, z)
        rock.rotation.y = random() * 6
        this.object.add(rock, this.under(x, z, 1.3))
        continue
      }
      const built = make(BLOCKS[block.what].file, BLOCKS[block.what].scale)
      if (!built) continue
      built.position.set(x, 0, z)
      if (block.what === 'mill') this.fan = built.getObjectByName('building_windmill_top_fan_red') ?? null
      this.object.add(built, this.under(x, z, block.wide + 1.2))
    }
    this.bridge(land)
    this.woods(land, random)
    this.pond(land, random)

    const boat = make('medieval/decoration/boat.gltf', 3.4)
    if (boat) {
      boat.position.set(22.5, WATER_LEVEL - 0.06, land.deep - 1.4)
      boat.rotation.y = 0.9
      this.sway.push(boat)
      this.object.add(boat)
    }
  }

  private under(x: number, z: number, wide: number): THREE.Mesh {
    const dark = shadow(wide)
    dark.position.set(x, 0.02, z)
    return dark
  }

  /** Planks over the river where the road meets it, with a rail on each side. */
  private bridge(land: Land): void {
    const tiles: { x: number; z: number }[] = []
    for (let z = 0; z < land.deep; z += 1) for (let x = 0; x < land.wide; x += 1) if (land.ground[at(land, x, z)] === 'bridge') tiles.push({ x, z })
    if (!tiles.length) return
    const xs = tiles.map((tile) => tile.x)
    const zs = tiles.map((tile) => tile.z)
    const [x0, x1, z0, z1] = [Math.min(...xs) - 0.35, Math.max(...xs) + 1.35, Math.min(...zs), Math.max(...zs) + 1]
    const wood = bendable(new THREE.MeshLambertMaterial({ color: '#c58f5c' }))
    const dark = bendable(new THREE.MeshLambertMaterial({ color: '#8f5f3a' }))
    const add = (wide: number, tall: number, deep: number, x: number, y: number, z: number, paint: THREE.Material) => {
      const part = new THREE.Mesh(new THREE.BoxGeometry(wide, tall, deep, Math.max(1, Math.round(wide)), 1, Math.max(1, Math.round(deep))), paint)
      part.position.set(x, y, z)
      this.own.push(part.geometry)
      this.object.add(part)
    }
    const planks = Math.round((x1 - x0) / 0.5)
    for (let n = 0; n < planks; n += 1) add(0.46, 0.1, z1 - z0 + 0.3, x0 + (n + 0.5) * ((x1 - x0) / planks), -0.04, (z0 + z1) / 2, n % 2 ? wood : dark)
    for (const z of [z0 - 0.1, z1 + 0.1]) {
      add(x1 - x0, 0.08, 0.1, (x0 + x1) / 2, 0.5, z, dark)
      for (let x = x0 + 0.1; x <= x1; x += (x1 - x0 - 0.2) / 3) add(0.12, 0.6, 0.12, x, 0.25, z, wood)
    }
  }

  /** The woods all round: a great many of four trees, each kind drawn in one go. */
  private woods(land: Land, random: () => number): void {
    const spots: { x: number; z: number }[] = []
    const REACH = 7
    for (let z = -REACH; z < SHORE - 1; z += 1.8) {
      for (let x = -REACH; x < land.wide + REACH; x += 1.8) {
        const [tx, tz] = [Math.floor(x), Math.floor(z)]
        const inWoods = tx < WOODS || tx >= land.wide - WOODS || tz < WOODS
        // The river runs on out of the village to the north, and a tree in it would be a mistake.
        const wet = tx >= 0 && tx < land.wide && land.ground[at(land, tx, Math.max(0, Math.min(land.deep - 1, tz)))] === 'water'
        if (!inWoods || wet || (inside(land, tx, tz) && !land.solid[at(land, tx, tz)])) continue
        spots.push({ x: x + random() * 0.9, z: z + random() * 0.9 })
      }
    }
    const turn = new THREE.Matrix4()
    const size = new THREE.Vector3()
    const spin = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    const sorted = WOOD_TREES.map(() => [] as THREE.Matrix4[])
    const bushes: THREE.Matrix4[] = []
    const tufts: THREE.Matrix4[] = []
    for (const spot of spots) {
      const grow = 0.5 + random() * 0.32
      spin.setFromAxisAngle(up, random() * 6.28)
      sorted[Math.floor(random() * WOOD_TREES.length)].push(new THREE.Matrix4().compose(new THREE.Vector3(spot.x, 0.04, spot.z), spin, size.setScalar(grow)))
      if (random() < 0.45) bushes.push(new THREE.Matrix4().compose(new THREE.Vector3(spot.x + random() - 0.5, 0.04, spot.z + 0.7), spin, size.setScalar(0.9 + random() * 0.6)))
      if (random() < 0.8) tufts.push(turn.compose(new THREE.Vector3(spot.x + random() * 1.2 - 0.6, 0.04, spot.z + random() * 1.2 - 0.2), spin, size.setScalar(0.8 + random() * 0.5)).clone())
    }
    const many = (file: string, matrices: THREE.Matrix4[]) => {
      const shape = shapeOf(file)
      if (!shape || !matrices.length) return
      const mesh = new THREE.InstancedMesh(shape.geometry, shape.material, matrices.length)
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
      mesh.frustumCulled = false
      this.object.add(mesh)
    }
    WOOD_TREES.forEach((file, index) => many(file, sorted[index]))
    many(forest('Bush_3_A'), bushes)
    many(forest('Grass_1_A'), tufts)
  }

  private pond(land: Land, random: () => number): void {
    const wet: { x: number; z: number }[] = []
    for (let z = 17; z < SHORE; z += 1) for (let x = WOODS; x < 10; x += 1) if (land.ground[at(land, x, z)] === 'water') wet.push({ x, z })
    for (let n = 0; n < Math.min(5, wet.length); n += 1) {
      const tile = wet[Math.floor(random() * wet.length)]
      const lily = make('medieval/decoration/waterlily_A.gltf', 2.6 + random() * 1.4)
      if (!lily) continue
      lily.position.set(tile.x + 0.2 + random() * 0.6, WATER_LEVEL + 0.012, tile.z + 0.2 + random() * 0.6)
      lily.rotation.y = random() * 6
      this.sway.push(lily)
      this.object.add(lily)
    }
  }

  update({ time, dt, day }: View): void {
    if (this.fan) this.fan.rotation.z += dt * 0.7
    this.sway.forEach((one, index) => (one.rotation.z = Math.sin(time * 0.9 + index * 2.1) * 0.04))
    const light = (this.water.material as THREE.ShaderMaterial).uniforms.uLight.value as THREE.Color
    light.copy(day.sky.color).multiplyScalar(0.55 + (1 - day.night) * 0.45)
  }

  dispose(): void {
    for (const shape of this.own) shape.dispose()
    ;(this.ground.material as THREE.Material).dispose()
    ;(this.water.material as THREE.Material).dispose()
  }
}
