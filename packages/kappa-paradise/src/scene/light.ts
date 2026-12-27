import * as THREE from 'three'
import { glowing } from './kit'

/**
 * The time of day.
 *
 * Six moments, and every moment between two of them is a mix. Everything that
 * is lit reads the one set of numbers at the bottom, so the sky cannot be at
 * noon while the grass is at dusk. Night is blue and never black: somebody who
 * plays after dark still has to find their own door.
 */
interface Moment {
  /** 0 midnight, 0.5 noon. */
  at: number
  top: string
  low: string
  sun: string
  sunny: number
  above: string
  below: string
  soft: number
  /** How much lamps and windows are lit, 0 to 1. */
  night: number
}

const DAY: readonly Moment[] = [
  { at: 0, top: '#101a4a', low: '#3b4f96', sun: '#9fb6ff', sunny: 0.55, above: '#7f93dc', below: '#27325f', soft: 1.25, night: 1 },
  { at: 0.21, top: '#16215a', low: '#46589f', sun: '#9fb6ff', sunny: 0.55, above: '#7f93dc', below: '#27325f', soft: 1.25, night: 1 },
  { at: 0.27, top: '#6fa9e6', low: '#ffd3a1', sun: '#ffd0a0', sunny: 1.5, above: '#ffe6cf', below: '#6c7f5c', soft: 1.45, night: 0.25 },
  { at: 0.36, top: '#48b4f0', low: '#c9f0ff', sun: '#fff6df', sunny: 2.1, above: '#ffffff', below: '#7fa565', soft: 1.6, night: 0 },
  { at: 0.68, top: '#3fa9ec', low: '#d6f3ff', sun: '#fff1d0', sunny: 2.1, above: '#ffffff', below: '#7fa565', soft: 1.6, night: 0 },
  { at: 0.77, top: '#7460c4', low: '#ffb27a', sun: '#ff9f6b', sunny: 1.7, above: '#ffd2b8', below: '#6a5a6c', soft: 1.35, night: 0.45 },
  { at: 0.85, top: '#1b2468', low: '#5d5aa8', sun: '#a5b4ff', sunny: 0.6, above: '#8592dc', below: '#2a3362', soft: 1.25, night: 1 },
  { at: 1, top: '#101a4a', low: '#3b4f96', sun: '#9fb6ff', sunny: 0.55, above: '#7f93dc', below: '#27325f', soft: 1.25, night: 1 },
]

const COLOURS = ['top', 'low', 'sun', 'above', 'below'] as const
const parsed = DAY.map((moment) => Object.fromEntries(COLOURS.map((name) => [name, new THREE.Color(moment[name])])) as Record<(typeof COLOURS)[number], THREE.Color>)

export class Daylight {
  readonly top = new THREE.Color()
  readonly low = new THREE.Color()
  readonly sun = new THREE.DirectionalLight()
  readonly sky = new THREE.HemisphereLight()
  night = 0

  constructor() {
    this.sun.position.set(-6, 12, 8)
    this.set(0.4, false)
  }

  /** `indoors` is a room with the lamp on: warm, and the same at any hour. */
  set(time: number, indoors: boolean): void {
    const t = ((time % 1) + 1) % 1
    const next = Math.max(1, DAY.findIndex((moment) => moment.at > t))
    const [a, b] = [DAY[next - 1], DAY[next]]
    const mix = THREE.MathUtils.smoothstep(t, a.at, b.at)
    const colour = (name: (typeof COLOURS)[number], into: THREE.Color) => into.lerpColors(parsed[next - 1][name], parsed[next][name], mix)
    colour('top', this.top)
    colour('low', this.low)
    this.night = THREE.MathUtils.lerp(a.night, b.night, mix)
    if (indoors) {
      this.sun.color.set('#fff1d6')
      this.sun.intensity = 1.5
      this.sky.color.set('#fff6ea')
      this.sky.groundColor.set('#b89a84')
      this.sky.intensity = 1.5
    } else {
      colour('sun', this.sun.color)
      colour('above', this.sky.color)
      colour('below', this.sky.groundColor)
      this.sun.intensity = THREE.MathUtils.lerp(a.sunny, b.sunny, mix)
      this.sky.intensity = THREE.MathUtils.lerp(a.soft, b.soft, mix)
    }
    for (const material of glowing) material.emissiveIntensity = 0.25 + this.night * 1.1
  }
}
