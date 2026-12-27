import * as THREE from 'three'
import type { Dir, Room, Tilted } from '../rules'
import { Bubbles } from './bubbles'
import { Crowd, slideTime } from './crowd'
import { Eye } from './eye'
import { glassMaterial } from './glass'
import { Lens } from './lens'
import { easeMood, MARBLE, moodOf, PINK, time } from './palette'
import { Sea } from './sea'
import { Sky } from './sky'
import { Sparks } from './sparks'
import { Tray } from './tray'

/**
 * Everything that is drawn, behind one door.
 *
 * It owns its canvas and its loop and nothing of the game. It is given a room
 * and who stands where (`set`), a tilt to act out (`slide`, which says how long
 * that takes), and then where they really are now (`settle`).
 */
const DUST = new THREE.Color(MARBLE)
const SPLASH = new THREE.Color('#8ff4ff')
const HEART = new THREE.Color(PINK)

export class Stage {
  readonly eye = new Eye()
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private glass = glassMaterial()
  private sky = new Sky()
  private sea = new Sea()
  private tray = new Tray(this.glass)
  private sparks = new Sparks()
  private crowd = new Crowd(this.glass, (who, at, far, wet) => this.landed(who, at, far, wet))
  private bubbles: Bubbles
  private lens: Lens
  private watch: ResizeObserver
  private room: Room | null = null
  private wide = 1
  private high = 1
  private ratio = Math.min(2, window.devicePixelRatio || 1)
  private slow = 0
  private last = 0
  private running = 0
  private fresh = true

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NoToneMapping
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)
    this.tray.group.add(this.crowd.group, this.sparks.group)
    this.scene.add(this.sky.mesh, this.sea.mesh, this.tray.group)
    this.bubbles = new Bubbles(host)
    this.lens = new Lens(this.renderer, this.scene, this.eye.camera)
    this.watch = new ResizeObserver(() => this.size())
    this.watch.observe(host)
    this.size()
    this.running = requestAnimationFrame(this.frame)
  }

  /** A room, from nothing: everybody is where they are and nothing moves. */
  set(room: Room, crowd: readonly number[], cruise: boolean): void {
    this.room = room
    this.bubbles.clear()
    this.sparks.clear()
    this.tray.lay(room)
    this.tray.floor.point(null)
    this.crowd.put(room, crowd)
    this.eye.cruise = cruise
    this.eye.frame(room.wide, room.high)
    this.lens.rip(cruise ? 0.3 : 0.6)
  }

  /** Seconds until everybody has stopped. */
  slide(tilted: Tilted, dir: Dir): number {
    const long = slideTime(Math.max(...tilted.far))
    this.tray.floor.point(null)
    this.tray.tip(dir, long)
    this.crowd.slide(tilted, dir)
    return long
  }
  /** Nobody can go that way. It gives a little, so it does not look broken. */
  nudge(dir: Dir): void {
    this.tray.tip(dir, 0.07, 0.6)
  }
  settle(crowd: readonly number[]): void {
    if (this.room) this.crowd.put(this.room, crowd, true)
  }
  /** Somebody new has hold of somebody. */
  meet(who: number, text: string): void {
    const at = this.crowd.head(who)
    if (!at) return
    this.bubbles.say(who, text)
    this.sparks.ring(at.setY(0.05), HEART, 1.1)
    this.sparks.petals(at.setY(0.7), 12)
  }
  cheer(): void {
    this.crowd.cheer()
    this.sparks.petals(new THREE.Vector3(0, 0.8, 0), 150)
  }
  say(who: number, text: string): void {
    this.bubbles.say(who, text)
  }
  /** Arrows over the floor, or none. */
  point(dir: Dir | null): void {
    this.tray.floor.point(dir)
  }

  private landed(who: number, at: THREE.Vector3, far: number, wet: boolean): void {
    if (wet) {
      this.sparks.burst(at.setY(0.1), SPLASH, 46, 4)
      this.sparks.ring(at, SPLASH, 1.3)
      this.bubbles.say(who, 'glug')
    } else this.sparks.burst(at.setY(0.08), DUST, Math.min(12, 2 + far * 2), 1.6)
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
    if (!this.room) return
    time.value += dt
    easeMood(moodOf(this.room.no), this.fresh ? 1 : 1 - Math.exp(-dt * 3))
    this.fresh = false
    this.eye.update(dt)
    this.tray.update(dt)
    this.crowd.update(dt)
    this.sparks.update(dt)
    this.bubbles.update(dt, this.eye.camera, this.crowd.head, this.wide, this.high)
    this.sky.mesh.position.copy(this.eye.camera.position)
    this.lens.render(dt)
  }

  dispose(): void {
    cancelAnimationFrame(this.running)
    this.watch.disconnect()
    this.bubbles.clear()
    for (const one of [this.crowd, this.tray, this.sparks, this.sea, this.sky, this.glass, this.lens, this.renderer]) one.dispose()
    this.renderer.domElement.remove()
  }
}
