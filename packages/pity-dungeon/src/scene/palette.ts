import * as THREE from 'three'
import type { BeastKind, Habit } from '../rules'

/** Neo vaporwave, in one place: three floors, each at its own hour of the same evening. */
export const PINK = '#ff4fb4'
export const CYAN = '#35e6ff'
export const VIOLET = '#9a6bff'
export const GOLD = '#ffd45c'
export const PEACH = '#ff9d76'
export const MINT = '#6ff5cf'
export const MARBLE = '#f3e9f7'
export const INK = '#140a3a'

export const BEAST_COLOURS: Record<BeastKind, string> = { cube: MINT, cursor: '#ffffff', dolphin: CYAN, popup: GOLD, bust: MARBLE, manager: PINK }
/** A ghost wears the colour of whatever made it one. */
export const HABIT_COLOURS: Record<Habit, string> = { hugger: MINT, pointer: '#e8f0ff', runner: CYAN, screamer: GOLD, standin: '#e3c8ff', trainee: PINK, sleeper: '#8fa4ff' }

type Mood = { top: string; haze: string; sun: string; low: string; tileA: string; tileB: string; sea: string; deep: string }
const MOODS: Mood[] = [
  { top: '#1b0d56', haze: '#5b2b9c', sun: '#ffc0a0', low: '#ff4fa8', tileA: '#4a2a94', tileB: '#8a4fc4', sea: '#241263', deep: '#130844' },
  { top: '#0b2360', haze: '#2f6fc0', sun: '#d8fff2', low: '#4fd8e8', tileA: '#1f6fae', tileB: '#4fb8d0', sea: '#12407e', deep: '#0a2158' },
  { top: '#2c0a4a', haze: '#8a2a7a', sun: '#ffd98a', low: '#ff5a6e', tileA: '#3a1450', tileB: '#5c1f62', sea: '#4a1258', deep: '#260838' },
]

export const now = Object.fromEntries((Object.keys(MOODS[0]) as (keyof Mood)[]).map((key) => [key, { value: new THREE.Color(MOODS[0][key]) }])) as Record<keyof Mood, { value: THREE.Color }>
export const time = { value: 0 }
/** How much daylight there is in the glass. It is always evening down here. */
export const dawn = { value: 0.22 }
/** How much of each floor's pattern is showing: they fade into each other between rooms. */
export const pattern = { value: new THREE.Vector3(1, 0, 0) }

const want = new THREE.Color()
const wanted = new THREE.Vector3()
export function easeMood(floor: number, share: number): void {
  for (const key of Object.keys(now) as (keyof Mood)[]) now[key].value.lerp(want.set(MOODS[floor][key]), share)
  pattern.value.lerp(wanted.set(Number(floor === 0), Number(floor === 1), Number(floor === 2)), share)
}
