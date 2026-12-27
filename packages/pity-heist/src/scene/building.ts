import * as THREE from 'three'
import { at, FLOOR, HIGH, roomOf, STATUE, WALL, WIDE, type Night } from '../night'
import { neonOf, SAFE } from './palette'

/**
 * The museum itself: everything that stands still all night.
 *
 * Walls are knee-high on purpose. The camera looks down over them, and a wall
 * you can see across is what makes a guard on the other side of it worth
 * worrying about.
 */
const TALL = 1.05
export const floorTime = { value: 0 }

export class Building {
  readonly group = new THREE.Group()
  private floor: THREE.ShaderMaterial
  private bin: { dispose(): void }[] = []

  constructor(night: Night) {
    this.floor = this.keep(floorMaterial())
    const ground = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(WIDE, HIGH)), this.floor)
    ground.rotation.x = -Math.PI / 2
    ground.position.set((WIDE - 1) / 2, 0, (HIGH - 1) / 2)
    this.group.add(ground)
    this.walls(night)
    this.statues(night)
    this.mat(night)
  }

  /** Torchlight follows whoever is looking; the red comes up with the alarm. */
  light(x: number, y: number, alarm: number, dt: number): void {
    floorTime.value += dt
    this.floor.uniforms.uMe.value.set(x, y)
    this.floor.uniforms.uAlarm.value = alarm
  }

  private keep<T extends { dispose(): void }>(thing: T): T {
    this.bin.push(thing)
    return thing
  }

  private walls({ plan, seed }: Night): void {
    const blocks: [number, number][] = []
    const tubes: { x: number; y: number; along: boolean; room: number }[] = []
    const open = (x: number, y: number) => x >= 0 && y >= 0 && x < WIDE && y < HIGH && plan.tiles[at(x, y)] !== WALL
    for (let y = 0; y < HIGH; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        if (plan.tiles[at(x, y)] !== WALL) continue
        blocks.push([x, y])
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (open(x + dx, y + dy)) tubes.push({ x: x + dx * 0.48, y: y + dy * 0.48, along: dy !== 0, room: roomOf(x + dx, y + dy) })
        }
      }
    }
    const wall = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(1, TALL, 1)), this.keep(new THREE.MeshLambertMaterial({ color: '#1b1242' })), blocks.length)
    const place = new THREE.Matrix4()
    blocks.forEach(([x, y], index) => wall.setMatrixAt(index, place.makeTranslation(x, TALL / 2, y)))
    const tube = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(1, 0.06, 0.06)), this.keep(new THREE.MeshBasicMaterial()), tubes.length)
    const colour = new THREE.Color()
    tubes.forEach(({ x, y, along, room }, index) => {
      place.makeRotationY(along ? 0 : Math.PI / 2).setPosition(x, TALL, y)
      tube.setMatrixAt(index, place)
      tube.setColorAt(index, colour.set(neonOf(seed, room)))
    })
    this.keep(wall)
    this.keep(tube)
    this.group.add(wall, tube)
  }

  private statues({ plan, seed }: Night): void {
    const spots: { x: number; y: number; kind: number; room: number }[] = []
    for (let y = 0; y < HIGH; y += 1) {
      for (let x = 0; x < WIDE; x += 1) if (plan.tiles[at(x, y)] === STATUE) spots.push({ x, y, kind: (x * 7 + y * 13 + seed) % 4, room: roomOf(x, y) })
    }
    const place = new THREE.Matrix4()
    const colour = new THREE.Color()
    const plinth = this.keep(new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(0.92, 0.55, 0.92)), this.keep(new THREE.MeshLambertMaterial({ color: '#2a1d5e' })), spots.length))
    const rim = this.keep(new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(0.96, 0.04, 0.96)), this.keep(new THREE.MeshBasicMaterial()), spots.length))
    spots.forEach(({ x, y, room }, index) => {
      plinth.setMatrixAt(index, place.makeTranslation(x, 0.275, y))
      rim.setMatrixAt(index, place.makeTranslation(x, 0.56, y))
      rim.setColorAt(index, colour.set(neonOf(seed, room)).multiplyScalar(0.55))
    })
    this.group.add(plinth, rim)
    const shapes = [new THREE.IcosahedronGeometry(0.36, 0), new THREE.ConeGeometry(0.34, 0.95, 5), new THREE.TorusGeometry(0.28, 0.11, 8, 18), new THREE.CylinderGeometry(0.16, 0.3, 0.95, 7)]
    const marble = this.keep(new THREE.MeshLambertMaterial({ flatShading: true }))
    shapes.forEach((shape, kind) => {
      const these = spots.filter((one) => one.kind === kind)
      const mesh = this.keep(new THREE.InstancedMesh(this.keep(shape), marble, Math.max(1, these.length)))
      mesh.count = these.length
      these.forEach(({ x, y, room }, index) => {
        mesh.setMatrixAt(index, place.makeRotationY(x + y).setPosition(x, 1.02, y))
        mesh.setColorAt(index, colour.set(neonOf(seed, room)).lerp(new THREE.Color('#ffffff'), 0.35))
      })
      this.group.add(mesh)
    })
  }

  private mat({ plan: { mat } }: Night): void {
    const [x, y] = [mat.x + (mat.wide - 1) / 2, mat.y + (mat.high - 1) / 2]
    const rug = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(mat.wide, mat.high)), this.keep(new THREE.MeshBasicMaterial({ color: SAFE, transparent: true, opacity: 0.22, depthWrite: false })))
    rug.rotation.x = -Math.PI / 2
    rug.position.set(x, 0.012, y)
    this.group.add(rug)
    const line = this.keep(new THREE.MeshBasicMaterial({ color: SAFE }))
    for (const [wide, high, dx, dy] of [[mat.wide, 0.07, 0, -mat.high / 2], [mat.wide, 0.07, 0, mat.high / 2], [0.07, mat.high, -mat.wide / 2, 0], [0.07, mat.high, mat.wide / 2, 0]]) {
      const edge = new THREE.Mesh(this.keep(new THREE.BoxGeometry(wide, 0.03, high)), line)
      edge.position.set(x + dx, 0.02, y + dy)
      this.group.add(edge)
    }
  }

  dispose(): void {
    for (const thing of this.bin) thing.dispose()
  }
}

/** Polished floor: a tile pattern, brighter near you, and a red sweep once it is ringing. */
const floorMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uMe: { value: new THREE.Vector2() }, uAlarm: { value: 0 }, uTime: floorTime },
    vertexShader: 'varying vec2 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      uniform vec2 uMe; uniform float uAlarm, uTime; varying vec2 vAt;
      void main() {
        vec2 cell = floor(vAt + 0.5);
        vec2 edge = abs(fract(vAt + 0.5) - 0.5);
        float line = smoothstep(0.47, 0.5, max(edge.x, edge.y));
        float odd = mod(cell.x + cell.y, 2.0);
        float near = 1.0 - smoothstep(1.5, 13.0, distance(vAt, uMe));
        vec3 col = mix(vec3(0.05, 0.028, 0.15), vec3(0.066, 0.038, 0.19), odd);
        col += vec3(0.16, 0.09, 0.36) * line * 0.6;
        col *= 0.42 + near * 0.75;
        float sweep = 0.5 + 0.5 * sin(uTime * 5.0 + vAt.x * 0.25);
        col = mix(col, vec3(0.5, 0.03, 0.12), uAlarm * sweep * 0.5);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })

/** Whether there is floor here at all; a tap on a wall points at nothing. */
export const isFloor = ({ plan }: Night, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < WIDE && y < HIGH && plan.tiles[at(Math.round(x), Math.round(y))] === FLOOR
