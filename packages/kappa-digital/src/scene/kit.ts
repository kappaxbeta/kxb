import * as THREE from 'three'

/**
 * Building bricks. Everything in the village that is not a critter is made of
 * these, in code, so there is nothing to download and every edge can shine.
 *
 * A brick knows at each corner how far it is to each side of its own face, in
 * metres. That is all ./paint needs to draw the light along an edge.
 */
export interface Look {
  colour: string
  /** Shines by itself: 0 to 1. */
  glow?: number
  /** How bright its edges are: 0 to 1. */
  edge?: number
  sway?: number
  finish?: 0 | 1 | 2
}
export type Point = [number, number, number]
const NO_EDGE = 50

export class Kit {
  private position: number[] = []
  private normal: number[] = []
  private colour: number[] = []
  private edge: number[] = []
  private trait: number[] = []
  private place = new THREE.Matrix4()

  /** Everything after this is moved and turned by it. */
  at(x = 0, y = 0, z = 0, turnY = 0, turnX = 0, turnZ = 0): this {
    this.place.makeRotationFromEuler(new THREE.Euler(turnX, turnY, turnZ, 'YXZ')).setPosition(x, y, z)
    return this
  }

  /** Standing on `y`, centred on x and z. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, look: Look): this {
    const [a, b, c, e, t] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h]
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], look, w, h)
    this.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], look, w, h)
    this.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], look, d, h)
    this.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], look, d, h)
    this.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c], look, w, d)
    return this.quad([a, y, c], [b, y, c], [b, y, e], [a, y, e], look, w, d)
  }

  /** Round, with as many sides as wanted. A `top` of zero is a point; four sides, turned an eighth, a pyramid. */
  drum(x: number, y: number, z: number, foot: number, top: number, h: number, sides: number, look: Look, turn = 0, deep = 1): this {
    // The sides of something round are no edges, or a pillar would be a bundle of sticks.
    const round = sides > 8
    const at = (index: number, r: number, height: number): Point => {
      const angle = turn + (index / sides) * Math.PI * 2
      return [x + Math.sin(angle) * r, height, z + Math.cos(angle) * r * deep]
    }
    const wide = 2 * Math.sin(Math.PI / sides) * Math.max(foot, top)
    const slope = Math.hypot(h, foot - top)
    for (let index = 0; index < sides; index += 1) {
      this.quad(at(index, foot, y), at(index + 1, foot, y), at(index + 1, top, y + h), at(index, top, y + h), look, round ? NO_EDGE * 2 : wide, slope, round ? NO_EDGE : 0)
      if (top > 0.01) this.slice([x, y + h, z], at(index, top, y + h), at(index + 1, top, y + h), look, top)
      if (foot > 0.01) this.slice([x, y, z], at(index + 1, foot, y), at(index, foot, y), look, foot)
    }
    return this
  }

  /** A ball, whole or only what is above `from`: -1 is all of it, 0 the upper half. */
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, look: Look, around = 14, from = -1): this {
    const up = Math.max(3, Math.round((around / 2) * (from < 0 ? 1 : 0.6)))
    const start = Math.asin(from)
    const at = (i: number, j: number): Point => {
      const [a, b] = [(i / around) * Math.PI * 2, start + (j / up) * (Math.PI / 2 - start)]
      return [x + Math.sin(a) * Math.cos(b) * rx, y + Math.sin(b) * ry, z + Math.cos(a) * Math.cos(b) * rz]
    }
    const pane = (Math.PI * 2 * Math.max(rx, rz)) / around
    for (let i = 0; i < around; i += 1) {
      for (let j = 0; j < up; j += 1) this.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), look, pane, (Math.PI * ry) / up / (from < 0 ? 1 : 2))
      if (from > -1) this.slice([x, y + from * ry, z], at(i + 1, 0), at(i, 0), look, Math.max(rx, rz))
    }
    return this
  }

  /** A flat outline pushed out to a depth: rings, arches, ramps, letters. Points run anticlockwise seen from the front. */
  slab(outer: [number, number][], inner: [number, number][] | null, z: number, d: number, look: Look): this {
    const [front, back] = [z + d / 2, z - d / 2]
    const long = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
    const wall = (line: [number, number][], outward: boolean) =>
      line.forEach((p, index) => {
        const q = line[(index + 1) % line.length]
        if (long(p, q) < 1e-4) return
        const [a, b] = outward ? [p, q] : [q, p]
        // Only a real corner is an edge; a curve is many short walls.
        const soft = long(p, q) < 0.3 * d + 0.12 && line.length > 8
        this.quad([a[0], a[1], front], [a[0], a[1], back], [b[0], b[1], back], [b[0], b[1], front], look, d, soft ? NO_EDGE * 2 : long(p, q), 0, soft ? NO_EDGE : 0)
      })
    wall(outer, true)
    if (inner) {
      wall(inner, false)
      outer.forEach((p, index) => {
        const [q, i, j] = [outer[(index + 1) % outer.length], inner[index], inner[(index + 1) % inner.length]]
        const band = Math.max(0.01, long(p, i))
        for (const [face, flip] of [[front, false], [back, true]] as const) {
          const [a, b, c, e]: Point[] = [[p[0], p[1], face], [q[0], q[1], face], [j[0], j[1], face], [i[0], i[1], face]]
          if (flip) this.quad(b, a, e, c, look, NO_EDGE * 2, band, NO_EDGE)
          else this.quad(a, b, c, e, look, NO_EDGE * 2, band, NO_EDGE)
        }
      })
      return this
    }
    const middle = outer.reduce(([x, y], one) => [x + one[0] / outer.length, y + one[1] / outer.length], [0, 0])
    outer.forEach((p, index) => {
      const q = outer[(index + 1) % outer.length]
      this.slice([middle[0], middle[1], front], [p[0], p[1], front], [q[0], q[1], front], look, 0.5)
      this.slice([middle[0], middle[1], back], [q[0], q[1], back], [p[0], p[1], back], look, 0.5)
    })
    return this
  }

  /** A flat ring standing up, or a disc when nothing is cut out of it. */
  ring(x: number, y: number, z: number, r: number, hole: number, d: number, look: Look): this {
    const round = (size: number) => circle(size, 24, size, y).map(([px, py]): [number, number] => [x + px, py])
    return this.slab(round(r), hole > 0 ? round(hole) : null, z, d, look)
  }

  /** Four corners, anticlockwise seen from its front. `fromU` and `fromV` push an edge out of sight. */
  quad(a: Point, b: Point, c: Point, d: Point, look: Look, w = 1, h = 1, fromU = 0, fromV = 0): this {
    this.corner([a, b, c], [[fromU, fromV], [fromU || w, fromV], [fromU || w, fromV || h]], look, w, h)
    this.corner([a, c, d], [[fromU, fromV], [fromU || w, fromV || h], [fromU, fromV || h]], look, w, h)
    return this
  }

  /** A piece of cake: only its crust is an edge. */
  private slice(middle: Point, p: Point, q: Point, look: Look, r: number): void {
    this.corner([middle, p, q], [[NO_EDGE, r], [NO_EDGE, 0], [NO_EDGE, 0]], look, NO_EDGE * 2, NO_EDGE * 2)
  }

  private corner(points: [Point, Point, Point], uv: [number, number][], look: Look, w: number, h: number): void {
    const [a, b, c] = points.map((one) => new THREE.Vector3(...one).applyMatrix4(this.place))
    const normal = b.clone().sub(a).cross(c.clone().sub(a))
    // A quad that runs to a point has two corners in one place; half of it is nothing.
    if (normal.lengthSq() < 1e-14) return
    normal.normalize()
    const colour = new THREE.Color(look.colour)
    ;[a, b, c].forEach((point, index) => {
      this.position.push(point.x, point.y, point.z)
      this.normal.push(normal.x, normal.y, normal.z)
      this.colour.push(colour.r, colour.g, colour.b)
      this.edge.push(uv[index][0], uv[index][1], w, h)
      this.trait.push(look.glow ?? 0, look.edge ?? 0.55, (look.sway ?? 0) * Math.max(0, point.y), look.finish ?? 0)
    })
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3))
    geometry.setAttribute('aColour', new THREE.Float32BufferAttribute(this.colour, 3))
    geometry.setAttribute('aEdge', new THREE.Float32BufferAttribute(this.edge, 4))
    geometry.setAttribute('aTrait', new THREE.Float32BufferAttribute(this.trait, 4))
    return geometry
  }
}

export const circle = (r: number, count: number, ry = r, y = 0): [number, number][] =>
  Array.from({ length: count }, (_, index) => [Math.cos((index / count) * Math.PI * 2) * r, y + Math.sin((index / count) * Math.PI * 2) * ry])
