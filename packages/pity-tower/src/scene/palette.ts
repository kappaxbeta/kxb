import * as THREE from 'three'
import type { GuestKind, TowerKind } from '../sim'

/** Neo vaporwave, in one place: neon at midnight, pastel by six, marble throughout. */
export const PINK = '#ff4fb4'
export const CYAN = '#35e6ff'
export const VIOLET = '#9a6bff'
export const GOLD = '#ffd45c'
export const PEACH = '#ff9d76'
export const MINT = '#6ff5cf'
export const MARBLE = '#f3e9f7'
export const INK = '#140a3a'

/** The gates, and everything that belongs to one: cyan above, pink below. */
export const GATE_COLOURS = [CYAN, PINK] as const
/** What a tower's plinth is lined with at each level. */
export const LEVEL_COLOURS = [CYAN, PINK, GOLD] as const
export const TOWER_COLOURS: Record<TowerKind, string> = { palm: MINT, slush: CYAN, boombox: PINK, crt: VIOLET, bust: GOLD }
export const GUEST_COLOURS: Record<GuestKind, string> = { skater: PEACH, mannequin: MARBLE, dolphin: CYAN, sax: GOLD, limo: VIOLET, manager: PINK }

type Mood = { top: string; haze: string; sun: string; low: string; tileA: string; tileB: string; road: string; sea: string; deep: string }
/** Four moments of one night. Everything in between is mixed from its neighbours. */
const MOODS: [at: number, mood: Mood][] = [
  [0, { top: '#0b0533', haze: '#3a1c86', sun: '#ff8fd0', low: '#ff3d9e', tileA: '#37207f', tileB: '#5a34a6', road: '#120838', sea: '#160b4a', deep: '#0c0630' }],
  [0.45, { top: '#1a0f5c', haze: '#7a35b0', sun: '#ffb0a8', low: '#ff4fa8', tileA: '#54309c', tileB: '#7646b8', road: '#190b45', sea: '#2a1670', deep: '#170b4c' }],
  [0.8, { top: '#4a4bc4', haze: '#f08cc4', sun: '#ffd9a0', low: '#ff7fb0', tileA: '#9a68c8', tileB: '#c98ad6', road: '#2a1460', sea: '#4a4ab4', deep: '#33308c' }],
  [1, { top: '#6f9bf5', haze: '#ffc3d8', sun: '#fff0c2', low: '#ff9db8', tileA: '#c99be0', tileB: '#f2b8dc', road: '#3a1f78', sea: '#5fa9d8', deep: '#4a6cc4' }],
]

/** The colours of now, shared by every material. `set` moves all of them to a moment of the night. */
export const now = Object.fromEntries((Object.keys(MOODS[0][1]) as (keyof Mood)[]).map((key) => [key, { value: new THREE.Color(MOODS[0][1][key]) }])) as Record<keyof Mood, { value: THREE.Color }>
export const time = { value: 0 }
export const dawn = { value: 0 }

const from = new THREE.Color()
const to = new THREE.Color()
export function setDawn(share: number): void {
  dawn.value = share
  const next = Math.max(1, MOODS.findIndex(([at]) => at >= share))
  const [[a, one], [b, two]] = [MOODS[next - 1], MOODS[next]]
  const mix = Math.max(0, Math.min(1, (share - a) / (b - a)))
  for (const key of Object.keys(now) as (keyof Mood)[]) now[key].value.copy(from.set(one[key])).lerp(to.set(two[key]), mix)
}
