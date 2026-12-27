import * as THREE from 'three'
import { mix, REGION_LONG, REGIONS, type RegionId } from '../course'

/**
 * The time of day, which is also the place.
 *
 * Each part of the jungle has its light, and crossing from one to the next is
 * a slow change of it. Everything that is lit reads the one set of numbers at
 * the bottom, so nothing can be in yesterday's weather.
 */
interface Light {
  zenith: string
  horizon: string
  fog: string
  sun: string
  sunny: number
  above: string
  below: string
  soft: number
  /** How strongly the things that glow, glow. */
  glow: number
  thick: number
}

const LIGHTS: Record<RegionId, Light> = {
  morning: { zenith: '#4fb8c9', horizon: '#fff3c2', fog: '#c6e6a8', sun: '#fff0bd', sunny: 2.5, above: '#e4f7cf', below: '#41683c', soft: 1.7, glow: 0.15, thick: 0.0115 },
  falls: { zenith: '#2a8fc4', horizon: '#d6fbf2', fog: '#9adfd6', sun: '#f4fff0', sunny: 2.3, above: '#d2f6ff', below: '#2f6a6a', soft: 1.8, glow: 0.25, thick: 0.013 },
  ruins: { zenith: '#8a3f7c', horizon: '#ffcf7a', fog: '#f3a268', sun: '#ffc27a', sunny: 2.9, above: '#ffd9b4', below: '#6a3f55', soft: 1.35, glow: 0.5, thick: 0.0125 },
  night: { zenith: '#070b2c', horizon: '#2e5a8c', fog: '#1c3a66', sun: '#a9c8ff', sunny: 1.6, above: '#7f9fe4', below: '#1a2c54', soft: 1.7, glow: 1.5, thick: 0.0135 },
}

/** Metres before the end of a part in which the next one's light comes up. */
const DAWN = 70

const COLOURS = ['zenith', 'horizon', 'fog', 'sun', 'above', 'below'] as const
const NUMBERS = ['sunny', 'soft', 'glow', 'thick'] as const
type Lit = Record<(typeof COLOURS)[number], THREE.Color> & Record<(typeof NUMBERS)[number], number>

const parsed = Object.fromEntries(
  Object.entries(LIGHTS).map(([id, light]) => [id, Object.fromEntries(COLOURS.map((name) => [name, new THREE.Color(light[name])]))]),
) as Record<RegionId, Record<(typeof COLOURS)[number], THREE.Color>>

export class Daylight {
  readonly now: Lit = {
    zenith: new THREE.Color(),
    horizon: new THREE.Color(),
    fog: new THREE.Color(),
    sun: new THREE.Color(),
    above: new THREE.Color(),
    below: new THREE.Color(),
    sunny: 1,
    soft: 1,
    glow: 0,
    thick: 0.01,
  }
  readonly sun = new THREE.DirectionalLight()
  readonly sky = new THREE.HemisphereLight()
  readonly fog = new THREE.FogExp2(0, 0.01)

  constructor() {
    this.sun.position.set(-9, 14, 7)
    this.set(0)
  }

  set(s: number): void {
    const place = Math.max(0, s) / REGION_LONG
    const index = Math.floor(place)
    const into = (place - index) * REGION_LONG
    const at = THREE.MathUtils.smoothstep(into, REGION_LONG - DAWN, REGION_LONG)
    const from = REGIONS[index % REGIONS.length].id
    const to = REGIONS[(index + 1) % REGIONS.length].id
    for (const name of COLOURS) this.now[name].lerpColors(parsed[from][name], parsed[to][name], at)
    for (const name of NUMBERS) this.now[name] = mix(LIGHTS[from][name], LIGHTS[to][name], at)
    this.sun.color.copy(this.now.sun)
    this.sun.intensity = this.now.sunny
    this.sky.color.copy(this.now.above)
    this.sky.groundColor.copy(this.now.below)
    this.sky.intensity = this.now.soft
    this.fog.color.copy(this.now.fog)
    this.fog.density = this.now.thick
  }
}
