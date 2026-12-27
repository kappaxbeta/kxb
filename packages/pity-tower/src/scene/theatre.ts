import * as THREE from 'three'
import { dawnOf, HIGH, landOf, WIDE, type Cue, type Game } from '../sim'
import { Board } from './board'
import { Eye } from './eye'
import { glassMaterial } from './glass'
import { Lens } from './lens'
import { setDawn, time } from './palette'
import { cellX, cellY, X, Z } from './place'
import { NOTHING, type Show } from './show'
import { Sky } from './sky'
import { FLOOR_HIGH, FLOORS } from './towers'

/** To the foot of the spire: the spire itself may poke into the bar. */
const HOUSE_HIGH = FLOORS * FLOOR_HIGH + 0.4

/**
 * Everything that is drawn, behind one door.
 *
 * It owns its canvas, its loop and nothing of the night: every frame it reads
 * the game and what the screens want shown, and draws that. No React in here,
 * because a night changes ten times a second and none of it is a component.
 */
export class Theatre {
  readonly eye = new Eye()
  game: Game | null = null
  show: Show = NOTHING
  /** Called before each frame: the night moves on here, and so do keys held down. */
  onFrame: ((dt: number) => void) | null = null

  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private sky = new Sky()
  private material = glassMaterial()
  private board = new Board(this.material)
  private lens: Lens
  private watch: ResizeObserver
  private wide = 1
  private high = 1
  private ratio: number
  private slow = 0
  private last = 0
  private running = 0
  private seed = -1
  private light = -1
  private ahead = new THREE.Vector2()

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NoToneMapping
    this.ratio = Math.min(2, window.devicePixelRatio || 1)
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)
    this.scene.add(this.sky.mesh, this.board.group)
    this.lens = new Lens(this.renderer, this.scene, this.eye.camera)
    this.watch = new ResizeObserver(() => this.size())
    this.watch.observe(host)
    this.size()
    this.running = requestAnimationFrame(this.frame)
  }

  private size(): void {
    this.wide = Math.max(1, this.host.clientWidth)
    this.high = Math.max(1, this.host.clientHeight)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(this.wide, this.high, false)
    this.lens.size(this.wide, this.high, this.ratio)
    this.eye.size(this.wide, this.high)
  }

  private frame = (now: number): void => {
    this.running = requestAnimationFrame(this.frame)
    const gone = (now - this.last) / 1000 || 0.016
    this.last = now
    // The night is told the truth about a tab that slept; the picture is not made to jump for it.
    this.onFrame?.(gone)
    const dt = Math.min(0.1, gone)
    this.draw(dt)
    // A machine that cannot keep up gets fewer pixels before it gets fewer frames.
    this.slow = gone > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 2)
    if (this.slow > 50 && this.ratio > 0.8) {
      this.slow = 0
      this.ratio = Math.max(0.75, this.ratio * 0.8)
      this.size()
    }
  }

  private draw(dt: number): void {
    const { game, show, eye } = this
    if (!game) return
    time.value += dt
    if (game.seed !== this.seed) {
      this.seed = game.seed
      this.board.clear()
      const [x, y] = landOf(game.seed).tower
      this.eye.reachFor(X(x), HOUSE_HIGH, Z(y))
    }
    if (eye.cruise !== show.cruise) {
      eye.cruise = show.cruise
      if (!show.cruise) eye.settle()
    }
    // The cover shows the hour with the best light, whatever its demo has got to.
    const light = show.cruise ? 0.5 : dawnOf(game)
    this.light = this.light < 0 ? light : this.light + (light - this.light) * (1 - Math.exp(-dt * 2))
    setDawn(this.light)
    eye.update(dt)
    const { uniforms } = this.board.floor
    eye.ahead(this.ahead)
    uniforms.uLean.value = Math.sin(eye.now.tilt)
    // Snapped to the board's own sides, or the sun would swing about as the cover does.
    if (Math.abs(this.ahead.x) > Math.abs(this.ahead.y)) uniforms.uAhead.value.set(Math.sign(this.ahead.x), 0)
    else uniforms.uAhead.value.set(0, Math.sign(this.ahead.y))
    this.board.update(game, show, eye.camera, this.ahead, dt)
    this.sky.mesh.position.copy(eye.camera.position)
    this.lens.render(dt)
  }

  /** From the page's pixels to -1..1 across the picture. */
  private screen(x: number, y: number): [number, number] {
    const box = this.host.getBoundingClientRect()
    return [((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2]
  }

  /** The cell, with its fraction, under a point of the page; null off the board. */
  cell(x: number, y: number): [number, number] | null {
    const spot = this.eye.ground(...this.screen(x, y))
    if (!spot) return null
    const [cx, cy] = [cellX(spot.x), cellY(spot.z)]
    return cx < -1.2 || cy < -1 || cx > WIDE + 0.2 || cy > HIGH ? null : [cx, cy]
  }

  private spot = new THREE.Vector3()
  /** The tower a person meant: they point at the thing, and not at the tile it stands on. */
  towerAt(x: number, y: number, slop: number): number | null {
    const [sx, sy] = this.screen(x, y)
    let [best, near] = [null as number | null, slop]
    for (const one of this.game?.towers ?? []) {
      for (const height of [0.15, 0.7]) {
        this.spot.set(X(one.x), height, Z(one.y)).project(this.eye.camera)
        const away = Math.hypot((this.spot.x - sx) * this.wide * 0.5, (this.spot.y - sy) * this.high * 0.5)
        if (away < near) [best, near] = [one.id, away]
      }
    }
    return best
  }
  /** How many pixels wide a cell is, about. */
  get grain(): number {
    this.spot.set(0, 0, 0).project(this.eye.camera)
    const { x, y } = this.spot
    this.spot.set(this.eye.upright ? 0 : 1, 0, this.eye.upright ? 1 : 0).project(this.eye.camera)
    return Math.hypot((this.spot.x - x) * this.wide * 0.5, (this.spot.y - y) * this.high * 0.5)
  }

  /** Slides the world so that what was under the first point is under the second. */
  drag(fromX: number, fromY: number, toX: number, toY: number): void {
    const from = this.eye.ground(...this.screen(fromX, fromY))
    const to = this.eye.ground(...this.screen(toX, toY))
    if (from && to && from.distanceTo(to) < 40) this.eye.drag(from.x - to.x, from.z - to.z)
  }

  cue(cue: Cue): void {
    if (!this.game) return
    this.board.cue(cue, this.game)
    if (this.show.cruise) return
    if (cue.type === 'through') {
      this.eye.shake(0.1 + cue.bite * 0.06)
      this.lens.rip(0.3 + cue.bite * 0.1)
    } else if (cue.type === 'rewind') this.lens.rewind()
    else if (cue.type === 'glitch') this.lens.rip(0.7)
    else if (cue.type === 'fallen' && cue.kind === 'manager') this.eye.shake(0.3)
  }

  dispose(): void {
    cancelAnimationFrame(this.running)
    this.watch.disconnect()
    this.board.dispose()
    this.sky.dispose()
    this.material.dispose()
    this.lens.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
