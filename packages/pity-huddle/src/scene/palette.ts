import * as THREE from 'three'

/** Neo vaporwave, in one place, at four hours of the same evening: every ten puzzles it is the next one. */
export const PINK = '#ff4fb4'
export const CYAN = '#35e6ff'
export const VIOLET = '#9a6bff'
export const GOLD = '#ffd45c'
export const PEACH = '#ff9d76'
export const MINT = '#6ff5cf'
export const MARBLE = '#f3e9f7'
export const INK = '#140a3a'

/** What each of them wears, so that you can follow one of them across the room. */
export const COATS = [PINK, CYAN, GOLD, MINT, PEACH, VIOLET] as const

type Mood = { top: string; haze: string; sun: string; low: string; tileA: string; tileB: string; sea: string; deep: string }
const MOODS: Mood[] = [
  { top: '#1b0d56', haze: '#6b3bb0', sun: '#ffc0a0', low: '#ff4fa8', tileA: '#5a37ac', tileB: '#8d5ccb', sea: '#2a1670', deep: '#150a4a' },
  { top: '#0b2360', haze: '#2f6fc0', sun: '#d8fff2', low: '#4fd8e8', tileA: '#2a559f', tileB: '#4f86c4', sea: '#12407e', deep: '#0a2158' },
  { top: '#3a0a4a', haze: '#a2387e', sun: '#ffd98a', low: '#ff5a6e', tileA: '#7d2c6e', tileB: '#ae4a80', sea: '#4a1258', deep: '#260838' },
  { top: '#0d1038', haze: '#31408e', sun: '#ffb3f0', low: '#8b5cff', tileA: '#2e2f7a', tileB: '#4a4fa6', sea: '#141a52', deep: '#090c30' },
]
export const moodOf = (no: number) => Math.floor((no - 1) / 10) % MOODS.length

export const now = Object.fromEntries((Object.keys(MOODS[0]) as (keyof Mood)[]).map((key) => [key, { value: new THREE.Color(MOODS[0][key]) }])) as Record<keyof Mood, { value: THREE.Color }>
export const time = { value: 0 }
/** How much daylight there is in the glass. */
export const dawn = { value: 0.25 }

const want = new THREE.Color()
export function easeMood(mood: number, share: number): void {
  for (const key of Object.keys(now) as (keyof Mood)[]) now[key].value.lerp(want.set(MOODS[mood][key]), share)
}
