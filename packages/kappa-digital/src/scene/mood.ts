import * as THREE from 'three'

/** The day is a tape of twelve minutes, by the wall clock: peach, pink, magenta, indigo, and round again. */
export const TAPE = 720
interface Mood {
  top: string
  middle: string
  low: string
  sun: string
  shade: string
  sea: string
  night: number
}
const MOODS: Mood[] = [
  { top: '#7fd6f5', middle: '#ffc6e8', low: '#ffe3b0', sun: '#ffb35c', shade: '#8f7bea', sea: '#49cfd8', night: 0 },
  { top: '#8f8bff', middle: '#ff9fdc', low: '#ffd0a8', sun: '#ff8f6b', shade: '#7a5fe0', sea: '#3fbfe0', night: 0 },
  { top: '#3d1f8f', middle: '#e0459f', low: '#ff9a6b', sun: '#ff4f8b', shade: '#5a3fc4', sea: '#3a4fd0', night: 0.45 },
  { top: '#0d0838', middle: '#3a1a78', low: '#c23a9e', sun: '#ff3f9f', shade: '#4a35b0', sea: '#1c1f7a', night: 1 },
  { top: '#2f3f9f', middle: '#b06ad8', low: '#ffb0a0', sun: '#ff9f8b', shade: '#6a50cc', sea: '#2f7fc8', night: 0.4 },
]
/** Where in the tape we are, 0 to 1. */
export const tapeAt = (now: number): number => ((now / 1000) % TAPE) / TAPE

const mix = (a: string, b: string, share: number) => new THREE.Color(a).lerp(new THREE.Color(b), share)
export function moodAt(tape: number) {
  const at = tape * MOODS.length
  const [from, to] = [MOODS[Math.floor(at) % MOODS.length], MOODS[(Math.floor(at) + 1) % MOODS.length]]
  // Each mood holds for a while and then turns into the next.
  const share = THREE.MathUtils.smoothstep(at % 1, 0.45, 1)
  const blend = (key: 'top' | 'middle' | 'low' | 'sun' | 'shade' | 'sea') => mix(from[key], to[key], share)
  return { top: blend('top'), middle: blend('middle'), low: blend('low'), sun: blend('sun'), shade: blend('shade'), sea: blend('sea'), night: from.night + (to.night - from.night) * share }
}
/** Zero by day and one at midnight. */
export const nightAt = (now: number): number => moodAt(tapeAt(now)).night
export type Air = ReturnType<typeof moodAt>
