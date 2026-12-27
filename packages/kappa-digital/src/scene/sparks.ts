import * as THREE from 'three'

type At = { x: number; y: number; z: number }
interface Flash {
  thing: THREE.Object3D
  wait: number
  age: number
  long: number
  /** `share` runs from 0 to 1 over its life. */
  tick(share: number): void
}
type Glyph = 'plus' | 'heart' | 'up'

const drawn = (points: [number, number][]): THREE.ShapeGeometry => new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))))
const heart = (): THREE.ShapeGeometry =>
  drawn(Array.from({ length: 28 }, (_, index) => {
    const t = (index / 28) * Math.PI * 2
    return [Math.sin(t) ** 3 * 0.11, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * 0.11]
  }))
const [a, b] = [0.035, 0.11]

/**
 * What flies about when two people fight with cards: the cards themselves,
 * rings, splinters, domes, lightning and small signs. Each lives for less than
 * two seconds and fades in one direction only, so nothing here blinks.
 *
 * Solid colours and not light on light: by day the sky is nearly white, and
 * whatever is only added to it cannot be seen.
 */
export class Sparks {
  readonly group = new THREE.Group()
  private flashes: Flash[] = []
  private shapes = {
    ring: new THREE.RingGeometry(0.8, 1, 48),
    card: new THREE.PlaneGeometry(0.3, 0.42),
    face: new THREE.PlaneGeometry(0.22, 0.34),
    shard: drawn([[0, 0.5], [0.09, 0], [0, -0.12], [-0.09, 0]]),
    dome: new THREE.IcosahedronGeometry(0.88, 1),
    pillar: new THREE.CylinderGeometry(0.62, 0.72, 1, 24, 1, true),
    plus: drawn([[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]]),
    up: drawn([[0, b], [b, 0], [b, -0.06], [0, 0.05], [-b, -0.06], [-b, 0]]),
    heart: heart(),
  }

  private paint(colour: string, much = 1, wire = false): THREE.MeshBasicMaterial {
    const material = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: much, depthWrite: false, side: THREE.DoubleSide, wireframe: wire })
    material.toneMapped = false
    return material
  }
  private add(thing: THREE.Object3D, long: number, tick: (share: number) => void, wait = 0): void {
    // A long fight with quick fingers must not fill the scene.
    if (this.flashes.length > 90) this.drop(this.flashes.shift()!)
    thing.visible = false
    thing.traverse((one) => {
      one.frustumCulled = false
      one.renderOrder = 7
    })
    this.group.add(thing)
    this.flashes.push({ thing, wait, age: 0, long, tick })
  }
  private drop({ thing }: Flash): void {
    this.group.remove(thing)
    thing.traverse((one) => {
      const mesh = one as THREE.Mesh
      if (!mesh.isMesh) return
      ;(mesh.material as THREE.Material).dispose()
      if (mesh.userData.own) mesh.geometry.dispose()
    })
  }

  /** A card thrown at somebody, turning over as it goes. */
  card(from: At, to: At, colour: string, long: number): void {
    const [edge, face] = [new THREE.Mesh(this.shapes.card, this.paint(colour)), new THREE.Mesh(this.shapes.face, this.paint('#ffffff'))]
    face.position.z = 0.004
    const card = new THREE.Group()
    card.add(edge, face)
    const flat = Math.abs(to.x - from.x) > 0.5
    this.add(card, long, (share) => {
      const go = share * share * (3 - 2 * share)
      card.position.set(from.x + (to.x - from.x) * go, from.y + (to.y - from.y) * go + (flat ? Math.sin(go * Math.PI) * 0.35 : 0), from.z + 0.15)
      card.rotation.set(0, flat ? go * Math.PI * 4 : go * Math.PI * 2, flat ? -go * 1.2 : 0)
      card.scale.setScalar(flat ? 1 : 1 + go * 0.5)
      const left = flat ? 1 : 1 - Math.max(0, share - 0.6) / 0.4
      edge.material.opacity = face.material.opacity = left
    })
  }
  /** A ring that runs outwards, upright or along the ground. */
  shock(at: At, colour: string, wide: number, wait = 0, flat = false): void {
    const ring = new THREE.Mesh(this.shapes.ring, this.paint(colour))
    ring.position.set(at.x, at.y, at.z + (flat ? 0 : 0.2))
    if (flat) ring.rotation.x = -Math.PI / 2
    this.add(ring, 0.6, (share) => {
      ring.scale.setScalar(0.1 + wide * (1 - (1 - share) ** 3))
      ring.material.opacity = (1 - share) ** 1.5
    }, wait)
  }
  /** Splinters, pointing the way they fly. */
  shards(at: At, colour: string, count: number, strong: number): void {
    const group = new THREE.Group()
    const paints = [this.paint(colour), this.paint('#ffffff')]
    for (let index = 0; index < count; index += 1) {
      const angle = ((index + Math.random() * 0.7) / count) * Math.PI * 2
      const one = new THREE.Mesh(this.shapes.shard, paints[index % 3 === 0 ? 1 : 0])
      one.userData = { angle, far: (0.7 + Math.random() * 0.8) * strong, size: 0.5 + Math.random() * 0.8 }
      one.rotation.z = angle - Math.PI / 2
      group.add(one)
    }
    group.position.set(at.x, at.y, at.z + 0.25)
    this.add(group, 0.55, (share) => {
      const go = 1 - (1 - share) ** 3
      for (const one of group.children) {
        const { angle, far, size } = one.userData as { angle: number; far: number; size: number }
        one.position.set(Math.cos(angle) * far * go, Math.sin(angle) * far * go, 0)
        one.scale.setScalar(size * (1 - share))
      }
      for (const one of paints) one.opacity = 1 - share ** 3
    })
  }
  /** A shield: closing round somebody, or taking a blow and coming apart. */
  dome(at: At, colour: string, breaks: boolean): void {
    const [skin, wire] = [new THREE.Mesh(this.shapes.dome, this.paint(colour, 0.3)), new THREE.Mesh(this.shapes.dome, this.paint(breaks ? '#ffffff' : colour, 1, true))]
    const dome = new THREE.Group()
    dome.add(skin, wire)
    dome.position.set(at.x, at.y, at.z)
    this.add(dome, breaks ? 0.45 : 0.95, (share) => {
      dome.scale.setScalar(breaks ? 1 + share * 0.5 : 0.6 + 0.4 * (1 - (1 - share) ** 4))
      dome.rotation.y = share * 0.9
      const left = breaks ? 1 - share : Math.min(1, share * 5) * (1 - Math.max(0, share - 0.5) * 2)
      skin.material.opacity = left * 0.3
      wire.material.opacity = left
    })
  }
  /** Lightning out of nowhere in particular. It is there at once and leaves slowly. */
  bolts(at: At, colour: string): void {
    for (let bolt = 0; bolt < 3; bolt += 1) {
      const group = new THREE.Group()
      const foot = (bolt - 1) * 0.32
      const bends = Array.from({ length: 8 }, (_, index) => [foot + (index === 0 || index === 7 ? 0 : (Math.random() - 0.5) * 0.42) + (index / 7) * (bolt - 1) * 0.3, (index / 7) * 2.5] as const)
      for (const [wide, ink, deep] of [[0.07, colour, 0], [0.026, '#ffffff', 0.01]] as const) {
        const strip: number[] = []
        const order: number[] = []
        bends.forEach(([x, y], index) => {
          strip.push(x - wide, y, deep, x + wide, y, deep)
          if (index > 0) order.push(index * 2 - 2, index * 2 - 1, index * 2, index * 2 - 1, index * 2 + 1, index * 2)
        })
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3))
        geometry.setIndex(order)
        const mesh = new THREE.Mesh(geometry, this.paint(ink))
        mesh.userData.own = true
        group.add(mesh)
      }
      group.position.set(at.x, at.y, at.z + 0.3)
      this.add(group, 0.7, (share) => {
        for (const one of group.children) ((one as THREE.Mesh).material as THREE.Material).opacity = (1 - share) ** 1.6
      }, bolt * 0.08)
    }
  }
  /** Small signs that float up round somebody. */
  rise(glyph: Glyph, at: At, colour: string, count: number): void {
    for (let index = 0; index < count; index += 1) {
      const one = new THREE.Mesh(this.shapes[glyph], this.paint(colour))
      const [x, z] = [(Math.random() - 0.5) * 1.1, 0.25 + Math.random() * 0.25]
      this.add(one, 1.1, (share) => {
        one.position.set(at.x + x + Math.sin(share * 5 + index) * 0.07, at.y + share * 1.7, at.z + z)
        one.scale.setScalar(1.35 * Math.min(1, share * 6))
        one.material.opacity = 1 - share ** 3
      }, index * 0.07)
    }
  }
  /** A column of colour, for when something important has been said. */
  pillar(at: At, colour: string): void {
    const [outer, inner] = [new THREE.Mesh(this.shapes.pillar, this.paint(colour, 0.5)), new THREE.Mesh(this.shapes.pillar, this.paint('#ffffff', 0.4))]
    const pillar = new THREE.Group()
    pillar.add(outer, inner)
    this.add(pillar, 0.9, (share) => {
      const high = 3.4 * (1 - (1 - share) ** 4)
      pillar.position.set(at.x, at.y + high / 2, at.z)
      outer.scale.set(1 - share * 0.4, high, 1 - share * 0.4)
      inner.scale.set(0.6 - share * 0.5, high, 0.6 - share * 0.5)
      outer.material.opacity = 0.5 * (1 - share)
      inner.material.opacity = 0.4 * (1 - share)
    })
  }

  update(dt: number): void {
    this.flashes = this.flashes.filter((one) => {
      if (one.wait > 0) {
        one.wait -= dt
        return true
      }
      one.age += dt
      if (one.age >= one.long) {
        this.drop(one)
        return false
      }
      one.thing.visible = true
      one.tick(one.age / one.long)
      return true
    })
  }
  dispose(): void {
    for (const one of this.flashes) this.drop(one)
    for (const shape of Object.values(this.shapes)) shape.dispose()
  }
}
