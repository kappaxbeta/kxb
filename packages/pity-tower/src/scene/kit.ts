import * as THREE from 'three'

/**
 * Building bricks, the same four Pity Empire is made of. Every model is made of them.
 *
 * A brick knows, at each corner, how far it is to each side of its own face, in
 * cells. That is all ./neon needs to draw a tube of light along every edge, so
 * the outline costs no extra lines, no extra draw call and no post-processing.
 */
export type Look = {
  colour: string
  /** Wears the colour this copy was given instead of its own: 0 to 1. */
  team?: number
  /** Lit all over rather than along the edges: 0 to 1. */
  glow?: number
  /** Rows of lit windows on its sides. */
  windows?: boolean
  /** Cut from marble, with veins in it: 0 to 1. */
  marble?: number
}
type Point = [number, number, number]

export class Kit {
  private position: number[] = []
  private normal: number[] = []
  private colour: number[] = []
  private edge: number[] = []
  private trait: number[] = []
  private place = new THREE.Matrix4()

  /** Everything after this is moved and turned by it. */
  at(x: number, y: number, z: number, turnY = 0, turnX = 0, turnZ = 0): this {
    this.place.makeRotationFromEuler(new THREE.Euler(turnX, turnY, turnZ, 'YXZ')).setPosition(x, y, z)
    return this
  }

  /** Standing on `y`, centred on x and z. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, look: Look): this {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
    const t = y + h
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], look, w, h)
    this.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], look, w, h)
    this.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], look, d, h)
    this.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], look, d, h)
    this.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c], { ...look, windows: false }, w, d)
    this.quad([a, y, c], [b, y, c], [b, y, e], [a, y, e], { ...look, windows: false }, w, d)
    return this
  }

  /** A round thing with corners: `top` narrower than `foot` leans in, zero is a point. */
  drum(x: number, y: number, z: number, foot: number, top: number, h: number, sides: number, look: Look, turn = 0): this {
    for (let index = 0; index < sides; index += 1) {
      const p = turn + (index / sides) * Math.PI * 2
      const q = turn + ((index + 1) / sides) * Math.PI * 2
      const at = (angle: number, r: number, height: number): Point => [x + Math.sin(angle) * r, height, z + Math.cos(angle) * r]
      const wide = 2 * Math.sin(Math.PI / sides) * Math.max(foot, top)
      this.quad(at(p, foot, y), at(q, foot, y), at(q, top, y + h), at(p, top, y + h), look, wide, Math.hypot(h, foot - top))
      if (top > 0.01) this.slice([x, y + h, z], at(p, top, y + h), at(q, top, y + h), look, top)
      this.slice([x, y, z], at(q, foot, y), at(p, foot, y), look, foot)
    }
    return this
  }

  /** A roof: a wedge along x. */
  roof(x: number, y: number, z: number, w: number, h: number, d: number, look: Look): this {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
    const slope = Math.hypot(d / 2, h)
    this.quad([a, y, e], [b, y, e], [b, y + h, z], [a, y + h, z], look, w, slope)
    this.quad([b, y, c], [a, y, c], [a, y + h, z], [b, y + h, z], look, w, slope)
    this.quad([b, y, e], [b, y, c], [b, y + h, z], [b, y + h, z], look, d, h)
    this.quad([a, y, c], [a, y, e], [a, y + h, z], [a, y + h, z], look, d, h)
    return this
  }

  /** One flat piece with both faces showing. */
  sheet(a: Point, b: Point, c: Point, d: Point, look: Look): this {
    const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])
    this.quad(a, b, c, d, look, w, h)
    return this.quad(b, a, d, c, look, w, h)
  }

  private quad(a: Point, b: Point, c: Point, d: Point, look: Look, w: number, h: number): this {
    this.corner([a, b, c], [[0, 0], [w, 0], [w, h]], look, w, h)
    this.corner([a, c, d], [[0, 0], [w, h], [0, h]], look, w, h)
    return this
  }

  /** A piece of cake: only its crust is an edge. */
  private slice(middle: Point, p: Point, q: Point, look: Look, r: number): void {
    this.corner([middle, p, q], [[50, r], [50, 0], [50, 0]], { ...look, windows: false }, 100, 100)
  }

  private corner(points: [Point, Point, Point], uv: [number, number][], look: Look, w: number, h: number): void {
    const [a, b, c] = points.map((one) => new THREE.Vector3(...one).applyMatrix4(this.place))
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    // A wedge's gable is a quad with two corners in one place; half of it is nothing.
    if (!Number.isFinite(normal.x) || normal.lengthSq() < 0.5) return
    const colour = new THREE.Color(look.colour)
    ;[a, b, c].forEach((point, index) => {
      this.position.push(point.x, point.y, point.z)
      this.normal.push(normal.x, normal.y, normal.z)
      this.colour.push(colour.r, colour.g, colour.b)
      this.edge.push(uv[index][0], uv[index][1], w, h)
      this.trait.push(look.team ?? 0, look.glow ?? 0, look.windows ? 1 : 0, look.marble ?? 0)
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
