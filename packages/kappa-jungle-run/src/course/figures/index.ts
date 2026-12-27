import type { RegionId } from '../region'
import type { Grower } from '../grower'
import { crossing } from './crossing'
import { crumble } from './crumble'
import { fork } from './fork'
import { hall } from './hall'
import { leap } from './leap'
import { mushrooms } from './mushrooms'
import { rafts } from './rafts'
import { steps } from './steps'
import { trunk } from './trunk'
import { wallRun } from './wall-run'

/**
 * The figures a course is danced from.
 *
 * `from` is how far out one may first turn up, so the first few hundred metres
 * introduce them one after another. `likes` is where it belongs: it turns up
 * three times as often there. A new figure is a new file and a line here.
 */
export interface Entry {
  name: string
  lay: (g: Grower) => void
  from: number
  likes?: RegionId
}

export const FIGURES: readonly Entry[] = [
  { name: 'steps', lay: steps, from: 0 },
  { name: 'trunk', lay: trunk, from: 0, likes: 'morning' },
  { name: 'crossing', lay: crossing, from: 60, likes: 'morning' },
  { name: 'mushrooms', lay: mushrooms, from: 90, likes: 'night' },
  { name: 'wall-run', lay: wallRun, from: 140, likes: 'ruins' },
  { name: 'fork', lay: fork, from: 180 },
  { name: 'leap', lay: leap, from: 220, likes: 'falls' },
  { name: 'rafts', lay: rafts, from: 280, likes: 'falls' },
  { name: 'hall', lay: hall, from: 320, likes: 'ruins' },
  { name: 'crumble', lay: crumble, from: 380, likes: 'ruins' },
]
