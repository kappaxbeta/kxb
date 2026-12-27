import * as THREE from 'three'
import type { Dragon } from '../dragons'
import type { Cue, Run } from '../run'
import { aimBend, bend } from './bend'
import { CourseView } from './course-view'
import { Eye } from './eye'
import { Gates } from './gates'
import { Jungle } from './jungle'
import { Kappa } from './kappa'
import { Daylight } from './light'
import { Motes } from './motes'
import { Orbs } from './orbs'
import { Shade } from './shade'
import { Sky } from './sky'
import { Sparks } from './sparks'
import type { Piece, View } from './view'
import { Falls, River } from './water'

/** What there is to draw this frame: the run, and where he is between two steps of it. */
export interface Instant {
  run: Run
  s: number
  x: number
  y: number
  posing: boolean
  /** Paused: the same picture again. */
  still: boolean
  cues: readonly Cue[]
}

/**
 * Everything that is drawn, behind one door.
 *
 * It owns its canvas and its loop and nothing of the run: every frame it asks
 * for the instant (`onFrame`) and draws that. No React in here, because a run
 * changes a hundred and twenty times a second and none of it is a component.
 */
export class Theatre {
  readonly kappa = new Kappa()
  readonly gates = new Gates()
  onFrame: ((dt: number) => Instant) | null = null

  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private day = new Daylight()
  private eye = new Eye()
  private sparks = new Sparks()
  private motes = new Motes()
  private pieces: Piece[]
  private aura = new THREE.Color('#ffb23e')
  private wish = new THREE.Color('#ffb23e')
  private watch: ResizeObserver
  private tall = 1
  private ratio: number
  private slow = 0
  private last = 0
  private time = 0
  private ticket = 0
  private run: Run | null = null

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NoToneMapping
    this.ratio = Math.min(1.75, window.devicePixelRatio || 1)
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)
    this.pieces = [new Sky(), new River(), new Falls(), new Jungle(), this.gates, new CourseView(), new Shade(), this.kappa, new Orbs(), this.sparks, this.motes]
    this.scene.add(this.day.sun, this.day.sun.target, this.day.sky, ...this.pieces.map((one) => one.object))
    this.scene.fog = this.day.fog
    this.watch = new ResizeObserver(() => this.size())
    this.watch.observe(host)
    this.size()
    this.ticket = requestAnimationFrame(this.frame)
  }

  dress(dragon: Dragon): void {
    this.kappa.wear(dragon)
    this.wish.set(dragon.aura)
  }

  /** The next frame is somewhere else entirely. */
  cut(): void {
    this.eye.cut()
  }

  private size(): void {
    const wide = Math.max(1, this.host.clientWidth)
    this.tall = Math.max(1, this.host.clientHeight)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(wide, this.tall, false)
    this.eye.size(wide, this.tall)
  }

  private frame = (now: number): void => {
    this.ticket = requestAnimationFrame(this.frame)
    const gone = Math.max(0, (now - this.last) / 1000)
    this.last = now
    const dt = Math.min(0.1, gone)
    const instant = this.onFrame?.(dt)
    if (!instant) return
    this.draw(instant, instant.still ? 0 : dt)
    // A machine that cannot keep up gets fewer pixels before it gets fewer frames.
    this.slow = gone > 0.026 && gone < 0.5 ? this.slow + 1 : Math.max(0, this.slow - 2)
    if (this.slow > 45 && this.ratio > 0.75) {
      this.ratio = Math.max(0.75, this.ratio * 0.8)
      this.slow = 0
      this.size()
    }
  }

  private draw(instant: Instant, dt: number): void {
    this.time += dt
    if (this.run !== instant.run) {
      if (this.run) this.cut()
      this.run = instant.run
    }
    this.aura.lerp(this.wish, 1 - Math.exp(-dt * 6))
    this.day.set(instant.s)
    aimBend(instant.s)
    bend.uTime.value = this.time
    bend.uGlow.value = this.day.now.glow
    const view: View = { ...instant, dt, time: this.time, aura: this.aura, day: this.day, camera: this.eye.camera }
    this.eye.update(view)
    const pixels = this.tall * this.renderer.getPixelRatio()
    this.sparks.measure(pixels, this.eye.camera)
    this.motes.measure(pixels, this.eye.camera)
    for (const piece of this.pieces) piece.update(view)
    this.renderer.render(this.scene, this.eye.camera)
  }

  /** For whoever is looking into how much it costs. */
  get info() {
    return { ...this.renderer.info.render, geometries: this.renderer.info.memory.geometries, ratio: this.ratio }
  }

  dispose(): void {
    cancelAnimationFrame(this.ticket)
    this.watch.disconnect()
    for (const piece of this.pieces) piece.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
