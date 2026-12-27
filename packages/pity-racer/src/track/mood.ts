import { pick, type Random } from './random'

/** What time it is at the mall. Six skies, and everything that glows takes its colour from one. */
export type Mood = {
  name: string
  zenith: string
  dusk: string
  haze: string
  sunTop: string
  sunLow: string
  /** The two neon tubes along the road. */
  left: string
  right: string
  grid: string
}

export const MOODS: readonly Mood[] = [
  { name: 'SUNSET', zenith: '#0b0230', dusk: '#5a0f8a', haze: '#ff3d9a', sunTop: '#ffe14d', sunLow: '#ff2e88', left: '#ff2fa0', right: '#27e8ff', grid: '#c02cff' },
  { name: 'MIDNIGHT', zenith: '#01020f', dusk: '#0c1c5e', haze: '#1f6dff', sunTop: '#c9f4ff', sunLow: '#4c6bff', left: '#27e8ff', right: '#9a5cff', grid: '#1b58ff' },
  { name: 'MIAMI', zenith: '#05203f', dusk: '#0c7f9c', haze: '#ff8ac2', sunTop: '#fff2a8', sunLow: '#ff5fa8', left: '#3dffd0', right: '#ff5fb7', grid: '#18c9d6' },
  { name: 'ORCHID', zenith: '#120022', dusk: '#6a1a9c', haze: '#e67bff', sunTop: '#ffd1f7', sunLow: '#b13dff', left: '#ff7bf0', right: '#7dffef', grid: '#a63bff' },
  { name: 'EMBER', zenith: '#14020f', dusk: '#7a1038', haze: '#ff6a3d', sunTop: '#fff07a', sunLow: '#ff4a2e', left: '#ffb02e', right: '#ff2f7d', grid: '#ff3f6e' },
  { name: 'ARCTIC', zenith: '#020b1c', dusk: '#0c4a5e', haze: '#4dffc3', sunTop: '#eaffff', sunLow: '#38d6ff', left: '#5bffc0', right: '#68a8ff', grid: '#1fbf9f' },
]

export const moodOf = (random: Random): Mood => pick(random, MOODS)
