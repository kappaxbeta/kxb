import * as THREE from 'three'
import { floorOf, inside, type Happening, type Run, type Spot } from '../rules'
import { Bubbles } from './bubbles'
import { Cast } from './cast'
import { Eye } from './eye'
import { Floor } from './floor'
import { glassMaterial } from './glass'
import { Lens } from './lens'
import { easeMood, time } from './palette'
import { spotAt, X, Z } from './place'
import { Scenery } from './scenery'
import { Show } from './show'
import { Sky } from './sky'
import { Sparks } from './sparks'

/**
 * Everything that is drawn, behind one door.
 *
 * It owns its canvas and its loop and nothing of the game. It is given a run to
 * stand on the floor (`set`), the happenings of a turn to act out (`play`), and
 * then the run they led to (`settle`).
 */
export class Stage {
  readonly eye = new Eye()
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private glass = glassMaterial()
  private sky = new Sky()
  private floor = new Floor()
  private scenery = new Scenery(this.glass)
  private sparks = new Sparks()
  private cast = new Cast(this.glass)
  private bubbles: Bubbles
  private show: Show
  private lens: Lens
  private watch: ResizeObserver
  private run: Run | null = null
  /** Nothing is being acted out, so what is lit is the truth. */
  private quiet = true
  private wide = 1
  private high = 1
  private ratio = Math.min(2, window.devicePixelRatio || 1)
  private slow = 0
  private last = 0
  private running = 0
  private mood = 1

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NoToneMapping
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)
    this.scene.add(this.sky.mesh, this.floor.mesh, this.scenery.group, this.sparks.group, this.cast.group)
    this.bubbles = new Bubbles(host)
    this.lens = new Lens(this.renderer, this.scene, this.eye.camera)
    this.show = new Show(this.cast, this.sparks, this.bubbles, this.eye, this.lens)
    this.watch = new ResizeObserver(() => this.size())
    this.watch.observe(host)
    this.size()
    this.running = requestAnimationFrame(this.frame)
  }

  /** A room, from nothing: everybody is where they are and nothing moves. */
  set(run: Run, cruise: boolean): void {
    this.cast.clear()
    this.bubbles.clear()
    this.sparks.clear()
    this.eye.cruise = cruise
    this.eye.settle()
    this.settle(run)
    this.lens.rip(0.8)
  }

  play(beats: readonly Happening[], run: Run): void {
    this.quiet = false
    // Once they have swung, the floor has nothing more to say about it.
    if (beats.some((what) => what.type === 'go' && what.side === 'beasts')) this.floor.light(null)
    this.show.play(beats, run)
  }

  settle(run: Run): void {
    this.run = run
    this.quiet = true
    this.cast.match(run)
    this.show.place(run)
    this.floor.light(run.stage.at === 'play' && !this.eye.cruise ? run : null)
  }

  say(who: number, text: string): void {
    this.bubbles.say(who, text)
  }
  /** The tile the pointer is over, or none. */
  point(spot: Spot | null): void {
    this.floor.uniforms.uPick.value.set(spot ? X(spot.x) : 0, spot ? Z(spot.y) : 0, spot ? 1 : 0)
  }

  /** The tile under a point of the page, or null. */
  pick(x: number, y: number): Spot | null {
    const box = this.host.getBoundingClientRect()
    const at = this.eye.ground(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2)
    if (!at) return null
    const spot = spotAt(at.x, at.z)
    return inside(spot) ? spot : null
  }

  private size(): void {
    this.wide = Math.max(1, this.host.clientWidth)
    this.high = Math.max(1, this.host.clientHeight)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(this.wide, this.high, false)
    this.lens.size(this.wide, this.high, this.ratio)
    this.eye.size(this.wide, this.high)
  }

  private frame = (moment: number): void => {
    this.running = requestAnimationFrame(this.frame)
    const gone = (moment - this.last) / 1000 || 0.016
    this.last = moment
    this.draw(Math.min(0.1, gone))
    // A machine that cannot keep up gets fewer pixels before it gets fewer frames.
    this.slow = gone > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 2)
    if (this.slow > 50 && this.ratio > 0.8) {
      this.slow = 0
      this.ratio = Math.max(0.75, this.ratio * 0.8)
      this.size()
    }
  }

  private draw(dt: number): void {
    const { run } = this
    if (!run) return
    time.value += dt
    easeMood(floorOf(run.room), this.mood === 1 ? 1 : 1 - Math.exp(-dt * 4))
    this.mood = 0
    this.eye.update(dt)
    const you = this.cast.actors.get(0)
    this.floor.uniforms.uYou.value.set(you?.to.x ?? 0, you?.to.z ?? 0, you && !this.eye.cruise ? 1 : 0)
    this.scenery.update(run, dt)
    this.cast.update(run, dt, this.quiet && !this.eye.cruise)
    this.sparks.update(dt)
    this.bubbles.update(dt, this.eye.camera, this.show.head, this.wide, this.high)
    this.sky.mesh.position.copy(this.eye.camera.position)
    this.lens.render(dt)
  }

  dispose(): void {
    cancelAnimationFrame(this.running)
    this.watch.disconnect()
    this.bubbles.clear()
    for (const one of [this.cast, this.scenery, this.sparks, this.floor, this.sky, this.glass, this.lens, this.renderer]) one.dispose()
    this.renderer.domElement.remove()
  }
}
