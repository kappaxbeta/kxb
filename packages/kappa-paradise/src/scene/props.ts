import * as THREE from 'three'
import { flowerOf, FLOWERS, furnishingOf, FURNISHINGS, grown, isTree, middleOf, sizeOf, sortOf, TREES, treeOf, type Plant, type Thing } from '../village'
import { bentPoint } from './bend'
import { flowerMesh } from './flowers'
import { forest, make, shadow } from './kit'
import type { Piece, View } from './view'

/**
 * Everything that can be planted, picked, put down and taken up again.
 *
 * The village says what there is; this keeps one object per plant and per
 * thing, by id, and makes the two lists agree every frame. Nothing here decides
 * anything: a tree with three fruit drawn on it has three fruit because the
 * village says so.
 */
export const PROP_FILES: readonly string[] = [
  ...TREES.map((tree) => forest(tree.model, tree.colour)),
  ...TREES.flatMap((tree) => (tree.fruit ? [`resources/${tree.fruit.model}.gltf`] : [])),
  ...FURNISHINGS.map((thing) => `${thing.pack}/${thing.model}.gltf`),
]

interface Grown {
  group: THREE.Group
  /** What is drawn now, so a sprout can be swapped for a bloom. */
  stage: string
  body: THREE.Object3D | null
  fruit: THREE.Object3D[]
  pop: number
  shake: number
}

interface Put {
  group: THREE.Group
  pop: number
  glow: { sprite: THREE.Sprite; at: THREE.Vector3 } | null
}

const box = new THREE.Box3()
const middle = new THREE.Vector3()
const springy = (t: number) => 1 + Math.sin(t * Math.PI) * 0.25 * t - t * t

let halo: THREE.SpriteMaterial | null = null
function lampGlow(): THREE.Sprite {
  if (!halo) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const pen = canvas.getContext('2d')!
    const fade = pen.createRadialGradient(48, 48, 2, 48, 48, 48)
    fade.addColorStop(0, 'rgba(255,236,170,1)')
    fade.addColorStop(0.3, 'rgba(255,200,110,0.45)')
    fade.addColorStop(1, 'rgba(255,170,80,0)')
    pen.fillStyle = fade
    pen.fillRect(0, 0, 96, 96)
    halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })
  }
  const sprite = new THREE.Sprite(halo.clone())
  sprite.renderOrder = 4
  return sprite
}

export class Props implements Piece {
  readonly object = new THREE.Group()
  /** Lamp light, kept out of the bent world: a sprite is placed by hand where the bend puts its lamp. */
  readonly lights = new THREE.Group()
  private plants = new Map<number, Grown>()
  private things = new Map<number, Put>()

  private grow(plant: Plant): Grown {
    const group = new THREE.Group()
    group.position.set(plant.x + 0.5, 0, plant.z + 0.5)
    // Turned by its number, so a row of tulips is not a row of the same tulip.
    group.rotation.y = isTree(plant) ? (plant.id * 2.4) % 6.28 : ((plant.id * 1.7) % 1.2) - 0.6
    this.object.add(group)
    return { group, stage: '', body: null, fruit: [], pop: 0, shake: 0 }
  }

  private dress(one: Grown, plant: Plant): void {
    const sort = sortOf(plant.item)
    if (isTree(plant)) {
      const tree = treeOf(sort)
      if (!tree || one.body) return
      one.body = make(forest(tree.model, tree.colour), 0.5)
      if (!one.body) return
      const dark = shadow(1.9)
      one.group.add(one.body, dark)
      if (!tree.fruit) return
      // Hung on the side the camera is on, at heights read off the tree itself.
      box.setFromObject(one.body)
      const [tall, wide] = [box.max.y, Math.min(0.75, (box.max.x - box.min.x) / 2)]
      const spots = [[-0.55, 0.62, 0.62], [0.6, 0.7, 0.5], [0.05, 0.52, 0.82]]
      for (const [x, y, z] of spots) {
        const fruit = make(`resources/${tree.fruit.model}.gltf`, sort === 'orange' || sort === 'plum' ? 0.9 : 0.55)
        if (!fruit) continue
        fruit.position.set(x * wide, y * tall, z * wide)
        // Against the tree's own turn, so they always hang toward whoever is looking.
        fruit.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -one.group.rotation.y)
        one.fruit.push(fruit)
        one.group.add(fruit)
      }
      return
    }
    const stage = grown(plant) ? 'bloom' : 'sprout'
    if (one.stage === stage) return
    const flower = flowerOf(sort) ?? FLOWERS[0]
    if (one.body) one.group.remove(one.body)
    one.body = flowerMesh(flower, stage === 'bloom')
    one.group.add(one.body)
    if (one.stage) one.pop = 1
    one.stage = stage
  }

  private put(thing: Thing): Put | null {
    const kind = furnishingOf(sortOf(thing.item))
    const model = kind && make(`${kind.pack}/${kind.model}.gltf`, kind.scale)
    if (!kind || !model) return null
    const group = new THREE.Group()
    const at = middleOf(thing)
    group.position.set(at.x, 0, at.z)
    group.rotation.y = (thing.turn * Math.PI) / 2
    model.rotation.y = ((kind.spin ?? 0) * Math.PI) / 2
    // Kits disagree about where a model's middle is; a thing is drawn in the middle of its tiles regardless.
    box.setFromObject(model)
    box.getCenter(middle)
    model.position.x -= middle.x
    model.position.z -= middle.z
    group.add(model)
    if (!kind.flat) group.add(shadow(Math.max(kind.wide, kind.deep) + 0.5))
    let glow: Put['glow'] = null
    if (kind.use === 'lamp') {
      glow = { sprite: lampGlow(), at: new THREE.Vector3(at.x, kind.high ?? 1, at.z) }
      this.lights.add(glow.sprite)
    }
    this.object.add(group)
    return { group, pop: 0, glow }
  }

  update({ village, cues, dt, time, day }: View): void {
    const here = village.me.place
    for (const cue of cues) {
      if (cue.type === 'planted') {
        const one = this.plants.get(cue.id) ?? this.add(village.plants.find((plant) => plant.id === cue.id))
        if (one) one.pop = 1
      } else if (cue.type === 'shook') {
        const one = this.plants.get(cue.id)
        if (one) one.shake = 1
      }
    }

    const outside = here === 'village'
    const living = new Set<number>()
    if (outside) {
      for (const plant of village.plants) {
        living.add(plant.id)
        const one = this.plants.get(plant.id) ?? this.add(plant)!
        this.dress(one, plant)
        one.pop = Math.max(0, one.pop - dt * 2.6)
        one.shake = Math.max(0, one.shake - dt * 1.8)
        const size = isTree(plant) ? 0.2 + 0.8 * THREE.MathUtils.smoothstep(sizeOf(plant), 0, 1) : 1
        one.group.scale.setScalar(size * (one.pop > 0 ? springy(1 - one.pop) : 1))
        one.group.rotation.z = Math.sin(time * 34) * 0.07 * one.shake
        one.fruit.forEach((fruit, index) => (fruit.visible = index < plant.fruit))
      }
    }
    for (const [id, one] of this.plants) {
      if (living.has(id)) continue
      this.object.remove(one.group)
      this.plants.delete(id)
    }

    const standing = new Set<number>()
    for (const thing of village.things) {
      if (thing.place !== here) continue
      standing.add(thing.id)
      let one = this.things.get(thing.id)
      if (!one) {
        const made = this.put(thing)
        if (!made) continue
        made.pop = cues.some((cue) => cue.type === 'placed' && cue.id === thing.id) ? 1 : 0
        this.things.set(thing.id, (one = made))
      }
      one.pop = Math.max(0, one.pop - dt * 3)
      one.group.scale.setScalar(one.pop > 0 ? springy(1 - one.pop) : 1)
      if (one.glow) {
        // Indoors a lamp is on. Outdoors it waits for the evening.
        const lit = outside ? day.night : 0.75
        one.glow.sprite.visible = lit > 0.05
        one.glow.sprite.material.opacity = lit * (0.8 + Math.sin(time * 3 + thing.id) * 0.06)
        one.glow.sprite.position.copy(bentPoint(middle.copy(one.glow.at)))
        one.glow.sprite.scale.setScalar(2.6)
      }
    }
    for (const [id, one] of this.things) {
      if (standing.has(id)) continue
      this.object.remove(one.group)
      if (one.glow) {
        this.lights.remove(one.glow.sprite)
        one.glow.sprite.material.dispose()
      }
      this.things.delete(id)
    }
  }

  private add(plant: Plant | undefined): Grown | undefined {
    if (!plant) return undefined
    const one = this.grow(plant)
    this.plants.set(plant.id, one)
    return one
  }

  dispose(): void {
    for (const one of this.things.values()) one.glow?.sprite.material.dispose()
    halo?.map?.dispose()
    halo?.dispose()
    halo = null
  }
}
