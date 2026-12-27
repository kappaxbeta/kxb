import * as THREE from 'three'
import { MIDDLE, type Cue, type Game } from '../sim'
import { Eye, type Tab } from './eye'
import { GalaxyView } from './galaxy-view'
import { Lens } from './lens'
import { haze, neonMaterial, time } from './neon'
import { OrbitView } from './orbit-view'
import { MOODS } from './palette'
import { NOTHING, type Hit, type Show } from './show'
import { Sky } from './sky'
import { SurfaceView } from './surface-view'

/**
 * Everything that is drawn, behind one door.
 *
 * It owns its canvas, its loop and nothing of the war: every frame it reads the
 * game and what the screens want shown, and draws that. No React in here,
 * because a war changes ten times a second and none of it is a component.
 */
export class Theatre {
  readonly eye = new Eye()
  game: Game | null = null
  show: Show = NOTHING
  /** Names over planets and the like: elements of the page, kept over a spot in the scene. */
  readonly labels = new Map<string, { element: HTMLElement; x: number; y: number; z: number; tab: Tab }>()
  /** Called before each frame, for keys held down and the like. */
  onFrame: ((dt: number) => void) | null = null

  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private sky = new Sky()
  private material = neonMaterial()
  private surface = new SurfaceView(this.material)
  private orbit = new OrbitView(this.material)
  private galaxy = new GalaxyView(this.material)
  private lens: Lens
  private watch: ResizeObserver
  private wide = 1
  /** As ./play/hud.module.css has it: panels lie over the ground instead of beside it. */
  get narrow(): boolean {
    return this.wide <= 720
  }
  private high = 1
  private ratio: number
  private slow = 0
  private last = 0
  private running = 0
  private at = ''

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.NoToneMapping
    this.ratio = Math.min(2, window.devicePixelRatio || 1)
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' })
    host.prepend(this.renderer.domElement)
    this.scene.add(this.sky.mesh, this.surface.group, this.orbit.group, this.galaxy.group)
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
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0.016)
    this.last = now
    this.draw(dt)
    // A machine that cannot keep up gets fewer pixels before it gets fewer frames.
    this.slow = dt > 0.028 ? this.slow + 1 : Math.max(0, this.slow - 2)
    if (this.slow > 50 && this.ratio > 0.8) {
      this.slow = 0
      this.ratio = Math.max(0.75, this.ratio * 0.8)
      this.size()
    }
  }

  private draw(dt: number): void {
    const { game, show, eye } = this
    const planet = game?.planets[show.planet]
    if (!game || !planet) return
    time.value += dt
    this.onFrame?.(dt)
    // The cover flies low over the very city a war then starts in, so leaving it counts as arriving.
    const at = `${show.cruise ? 'cover:' : ''}${show.tab}:${show.tab === 'galaxy' ? game.seed : `${game.seed}:${show.planet}`}`
    if (at !== this.at) this.enter(at)
    if (show.cruise) {
      eye.goal.turn += dt * 0.045
      eye.goal.tilt = 0.36
      eye.goal.reach = 27
    }
    eye.update(dt)
    this.surface.group.visible = show.tab === 'surface'
    this.orbit.group.visible = show.tab === 'orbit'
    this.galaxy.group.visible = show.tab === 'galaxy'
    if (show.tab === 'surface') this.surface.update(game, planet, show, eye, dt)
    else if (show.tab === 'orbit') this.orbit.update(planet, show, eye, dt)
    else this.galaxy.update(game, show, eye, dt)
    this.sky.mesh.position.copy(eye.camera.position)
    this.lens.render(dt)
    this.name()
  }

  private enter(at: string): void {
    const { game, show, eye } = this
    const planet = game!.planets[show.planet]
    this.at = at
    const mood = MOODS[planet.trait]
    const space = show.tab !== 'surface'
    this.sky.wear(mood, space)
    haze.colour.value.set(mood.haze)
    haze.near.value = space ? 300 : 56
    haze.far.value = space ? 900 : 150
    if (show.tab === 'galaxy') eye.enter('galaxy', planet.x * 0.25, planet.y * 0.25, 116)
    else eye.enter(show.tab, 0, show.tab === 'surface' ? 1.5 : 0, show.tab === 'surface' ? 25 : 40)
  }

  /** From the page's pixels to -1..1 across the picture. */
  private screen(x: number, y: number): [number, number] {
    const box = this.host.getBoundingClientRect()
    // A host inside a scaled box is measured scaled; shares of it are the same either way.
    return [((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2]
  }

  private spot = new THREE.Vector3()
  /** Distance in page pixels from a point of the screen to a place in the scene. */
  private near(sx: number, sy: number) {
    return (x: number, y: number, z: number): number => {
      this.spot.set(x, y, z).project(this.eye.camera)
      return this.spot.z > 1 ? Infinity : Math.hypot((this.spot.x - sx) * this.wide * 0.5, (this.spot.y - sy) * this.high * 0.5)
    }
  }

  pick(x: number, y: number): Hit {
    const { game, show } = this
    const planet = game?.planets[show.planet]
    if (!game || !planet) return null
    const [sx, sy] = this.screen(x, y)
    const near = this.near(sx, sy)
    if (show.tab === 'surface') return this.surface.pick(planet, sx, sy, near, this.eye)
    if (show.tab === 'orbit') return this.orbit.pick(planet, sx, sy, near, this.eye)
    return this.galaxy.pick(game, near, (this.high * 3.4) / this.eye.now.reach)
  }

  /** The cell, with its fraction, under a point of the page; whatever is standing on it. */
  cell(x: number, y: number): [number, number] | null {
    const [sx, sy] = this.screen(x, y)
    const at = this.eye.ground(sx, sy)
    return at && [at.x + MIDDLE, at.z + MIDDLE]
  }

  /** Slides the world so that what was under the first point is under the second. */
  drag(fromX: number, fromY: number, toX: number, toY: number): void {
    const from = this.eye.ground(...this.screen(fromX, fromY))
    const to = this.eye.ground(...this.screen(toX, toY))
    if (from && to && from.distanceTo(to) < 60) this.eye.drag(from.x - to.x, from.z - to.z)
  }

  /** Turns the world by this angle, clockwise on the screen, about the ground under a point of the page. */
  twist(x: number, y: number, by: number): void {
    const held = this.eye.ground(...this.screen(x, y))
    this.eye.twist(by)
    const now = this.eye.ground(...this.screen(x, y))
    if (held && now && held.distanceTo(now) < 60) this.eye.drag(held.x - now.x, held.z - now.z)
  }

  /** Our own soldiers or ships inside a rectangle of the page. */
  within(x0: number, y0: number, x1: number, y1: number): number[] {
    const { game, show } = this
    const planet = game?.planets[show.planet]
    if (!planet || show.tab === 'galaxy') return []
    const [ax, ay] = this.screen(Math.min(x0, x1), Math.max(y0, y1))
    const [bx, by] = this.screen(Math.max(x0, x1), Math.min(y0, y1))
    const ground = show.tab === 'surface'
    return (ground ? planet.troops : planet.ships)
      .filter((one) => {
        if (one.owner !== show.me) return false
        this.spot.set(ground ? one.x - MIDDLE : one.x, ground ? 0.4 : 0, ground ? one.y - MIDDLE : one.y).project(this.eye.camera)
        return this.spot.x >= ax && this.spot.x <= bx && this.spot.y >= ay && this.spot.y <= by
      })
      .map((one) => one.id)
  }

  cue(cue: Cue): void {
    const { game, show } = this
    if (!game || !('planet' in cue) || cue.planet !== show.planet) return
    if (show.tab === 'surface') this.surface.cue(cue, game.planets[show.planet])
    if (show.tab === 'orbit') this.orbit.cue(cue)
    if (cue.type === 'boom' && cue.space === (show.tab === 'orbit') && show.tab !== 'galaxy') {
      this.eye.shake(cue.big * 0.05)
      if (cue.big >= 3) this.lens.rip(0.35)
    }
  }

  private name(): void {
    for (const { element, x, y, z, tab } of this.labels.values()) {
      this.spot.set(x, y, z).project(this.eye.camera)
      const shown = tab === this.show.tab && !this.show.cruise && this.spot.z < 1 && Math.abs(this.spot.x) < 1.1 && Math.abs(this.spot.y) < 1.1
      element.style.visibility = shown ? 'visible' : 'hidden'
      if (shown) element.style.transform = `translate(${(this.spot.x * 0.5 + 0.5) * this.wide}px, ${(0.5 - this.spot.y * 0.5) * this.high}px) translate(-50%, 0)`
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.running)
    this.watch.disconnect()
    this.surface.dispose()
    this.orbit.dispose()
    this.galaxy.dispose()
    this.sky.dispose()
    this.material.dispose()
    this.lens.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
