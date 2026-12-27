/**
 * Where on the way you are. The jungle changes every so often, so that "how
 * far" is something you can see and not only a number.
 */
export type RegionId = 'morning' | 'falls' | 'ruins' | 'night'

export const REGIONS: readonly { id: RegionId; name: string }[] = [
  { id: 'morning', name: 'Morning Canopy' },
  { id: 'falls', name: 'The Falls' },
  { id: 'ruins', name: 'Sunset Ruins' },
  { id: 'night', name: 'Glow Night' },
]
export const REGION_LONG = 350

export const regionIndex = (s: number) => Math.max(0, Math.floor(s / REGION_LONG))
export const regionAt = (s: number) => REGIONS[regionIndex(s) % REGIONS.length]
