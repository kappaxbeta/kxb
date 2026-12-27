import * as THREE from 'three'
import type { Mood, StandKind } from '../world'

/**
 * The colours.
 *
 * The island is a survey map that woke up: dark ground, bright contour lines.
 * So a mood is mostly two line colours - low ground and high ground, which is
 * also how you read height at a glance - and the sky they sit under.
 *
 * Glow is brightness, as in the other Pity games: past about 0.85 the bloom
 * picks it up (./lens). Keep fills dark and lines hot.
 */

export type Light = {
  /** The top of the sky, its horizon, and what fog fades to. */
  zenith: string
  horizon: string
  sun: string
  /** Ground fill, then the contour lines low down and high up. */
  rock: string
  low: string
  high: string
}

export const LIGHTS: Record<Mood, Light> = {
  dusk: { zenith: '#120428', horizon: '#7a2358', sun: '#ffb14a', rock: '#1c0f38', low: '#ff3fc8', high: '#ffc15e' },
  abyss: { zenith: '#01060f', horizon: '#0b3d63', sun: '#7df3ff', rock: '#07182f', low: '#2b6dff', high: '#3df5ff' },
  acid: { zenith: '#020d0c', horizon: '#1c5a3a', sun: '#e8ff5a', rock: '#0a2018', low: '#17d98b', high: '#d4ff3f' },
  frost: { zenith: '#0a1230', horizon: '#5a6fb0', sun: '#ffffff', rock: '#1a2547', low: '#8a7dff', high: '#e2f8ff' },
}

/** You are always this one; everybody else gets one of the others. */
export const OWN = '#4df3ff'
export const TINTS = ['#ff4f9a', '#ff8a3d', '#ffd84a', '#8dff5a', '#b57bff', '#ff5f5f', '#5bffc8', '#f59bff'] as const

/** The same colour for the same person on everybody's screen, whoever joined in what order. */
export function tintOf(id: string, own: boolean): string {
  if (own) return OWN
  if (id.startsWith('bot:')) return TINTS[Number(id.slice(4)) % TINTS.length] ?? TINTS[0]
  let hash = 7
  for (let index = 0; index < id.length; index += 1) hash = (Math.imul(hash, 31) + id.charCodeAt(index)) >>> 0
  return TINTS[hash % TINTS.length]
}

export const THINGS: Record<StandKind, string> = {
  overdrive: '#ff7a2f',
  haste: '#ffe14a',
  wings: '#c99bff',
  shield: '#4dc3ff',
  heart: '#ff5f8f',
  blaster: '#dcfdff',
  scatter: '#ff9d5c',
  rail: '#7dfff0',
  lobber: '#b6ff5c',
}

export const color = (hex: string, bright = 1): THREE.Color => new THREE.Color(hex).multiplyScalar(bright)

/** One clock for every animated shader. Set once a frame by ./scene. */
export const time = { value: 0 }
