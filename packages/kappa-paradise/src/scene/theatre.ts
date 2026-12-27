import * as THREE from 'three'
import { castOf, type Critter } from '../village'
import { bend } from './bend'
import { Figure, warmCritters } from './critter'
import { Eye } from './eye'
import { buildSky } from './ground'
import { fetchModel } from './kit'
import { Daylight } from './light'
import { Marks } from './marks'
import { PROP_FILES, Props } from './props'
import { Puffs } from './puffs'
import { Room } from './room'
import { Scenery, SCENERY_FILES } from './scenery'
import type { Instant, Piece, View } from './view'
import { timeOf } from '../village'

/**
 * Everything that is drawn, behind one door.
 *
 * It owns its canvas and its loop and nothing of the village: every frame it
 * asks for the instant (`onFrame`) and draws that. No React in here, because
 * somebody walking changes sixty times a second and none of it is a component.
 */
export class Theatre {
  onFrame: ((dt: number) => Instant | null) | null = null

  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private day = new Daylight()
  private eye = new Eye()
  private sky = buildSky()
  private outdoors = new THREE.Group()
  private scenery: Scenery | null = null
  private props = new Props()
  private room = new Room()
  private marks = new Marks()
  private puffs = new Puffs()
  private me = new Figure()
  private others = new Map<string, Figure>()
  private pieces: Piece[]
  private watch: ResizeObserver
  private ratio: number
  private slow = 0
  private last = 0
  private time = 0
  private ticket = 0
  private seed: number | null = null
  private place = ''

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NoToneMapping
    this.ratio = Math.min(2, window.devicePixelRatio || 1)
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)
    this.pieces = [this.props, this.room, this.marks, this.puffs]
    this.scene.add(this.sky.mesh, this.day.sun, this.day.sun.target, this.day.sky, this.outdoors, this.me.object, this.props.lights, ...this.pieces.map((one) => one.object))
    this.watch = new ResizeObserver(() => this.size())
    this.watch.observe(host)
    this.size()
    this.ticket = requestAnimationFrame(this.frame)
  }

  /** Fetches every model a village can need. Nothing is built until it is all here, so nothing pops in. */
  static warm(me: { kind: Critter; colour: string }): Promise<unknown> {
    return Promise.all([...new Set([...SCENERY_FILES, ...PROP_FILES])].map(fetchModel).concat(warmCritters([me, ...castOf(me)]) as Promise<never>))
  }

  /** A wave, a cheer, a reach: something you do once. */
  gesture(move: 'wave' | 'cheer' | 'pick' | 'use'): void {
    this.me.play(move)
  }

  private size(): void {
    const wide = Math.max(1, this.host.clientWidth)
    const tall = Math.max(1, this.host.clientHeight)
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(wide, tall, false)
    this.eye.size(wide, tall)
  }

  private frame = (now: number): void => {
    this.ticket = requestAnimationFrame(this.frame)
    const gone = Math.max(0, (now - this.last) / 1000)
    this.last = now
    const dt = Math.min(0.1, gone)
    const instant = this.onFrame?.(dt)
    if (!instant) return
    this.draw(instant, dt)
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
    const { village } = instant
    if (this.seed !== village.seed) {
      if (this.scenery) {
        this.outdoors.remove(this.scenery.object)
        this.scenery.dispose()
      }
      this.scenery = new Scenery(village.seed)
      this.outdoors.add(this.scenery.object)
      this.seed = village.seed
      this.eye.cut()
    }
    const here = village.me.place
    if (this.place !== here) {
      this.place = here
      this.eye.cut()
    }
    const indoors = here !== 'village'
    this.outdoors.visible = !indoors
    this.day.set(timeOf(village), indoors)
    if (indoors) {
      this.sky.top.set('#241a3a')
      this.sky.low.set('#3a2a4d')
    } else {
      this.sky.top.copy(this.day.top)
      this.sky.low.copy(this.day.low)
    }
    bend.uTime.value = this.time

    const view: View = { ...instant, dt, time: this.time, day: this.day, camera: this.eye.camera }
    this.eye.update(view)
    this.me.update(instant.me, dt)
    for (const cue of instant.cues) {
      if (cue.type === 'planted' || cue.type === 'placed' || cue.type === 'picked') this.me.play('pick')
      else if (cue.type === 'shook') this.me.play('use')
      else if (cue.type === 'gift') this.me.play('cheer')
    }

    const seen = new Set<string>()
    for (const other of instant.others) {
      if (other.place !== here) continue
      seen.add(other.id)
      let figure = this.others.get(other.id)
      if (!figure) {
        this.others.set(other.id, (figure = new Figure()))
        this.scene.add(figure.object)
      }
      figure.object.visible = true
      figure.update(other, dt)
      if (other.does) figure.play(other.does)
    }
    for (const [id, figure] of this.others) if (!seen.has(id)) figure.object.visible = false

    this.scenery?.update(view)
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
    this.scenery?.dispose()
    for (const piece of this.pieces) piece.dispose()
    this.me.dispose()
    for (const figure of this.others.values()) figure.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
