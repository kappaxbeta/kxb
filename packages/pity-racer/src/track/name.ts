import type { Shape } from './outline'
import { spoken } from '@kxb/tongue'
import { t } from '../german'
import { pick, type Random } from './random'

/** What a course is called: something half remembered, and the kind of road it is. */
const FIRST = ['CRYSTAL', 'PASTEL', 'CASSETTE', 'DOLPHIN', 'MARBLE', 'HOTEL', 'PALM', 'CHROME', 'VELVET', 'ARCADE', 'LASER', 'FLAMINGO', 'MODEM', 'SATURN', 'PLAZA', 'WEEKEND'] as const
const LAST: Record<Shape, readonly string[]> = {
  ring: ['SPEEDWAY', 'CIRCUIT', 'BOULEVARD', 'BAY'],
  eight: ['CROSSOVER', 'OVERPASS', 'EIGHT', 'EXCHANGE'],
  knot: ['KNOT', 'PRETZEL', 'TANGLE', 'SPAGHETTI'],
}

/** The same name for whoever reads German. */
export function readName(name: string): string {
  if (spoken() !== 'de') return name
  return name.split(' ').map((half) => t.any(half)).join('-')
}

export const courseName = (random: Random, shape: Shape): string => `${pick(random, FIRST)} ${pick(random, LAST[shape])}`
