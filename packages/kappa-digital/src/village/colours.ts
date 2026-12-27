import type { Kind, Who } from './state'

/** The colours the critters come in, which are the files in the site's `critters` pack. The first is how they come. */
export interface Colour {
  id: string
  name: string
  dot: string
}
const DOTS: Record<string, string> = {
  Red: '#e8405a', Blue: '#3f7bff', Green: '#3fc26a', Orange: '#ff8a3c', Pink: '#ff7ac8', Purple: '#9a5cff', Gold: '#ffc83d', Mint: '#7df0c8',
  Frost: '#bfe9ff', Midnight: '#2b2a6b', Choco: '#7a4a2e', Toxic: '#b6ff2e',
}
const set = (own: string): Colour[] => [own, ...Object.keys(DOTS).filter((name) => name !== own)].map((name) => ({ id: name === own ? '' : name, name, dot: DOTS[name] }))

export const COLOURS: Record<Kind, Colour[]> = { dragon: set('Red'), turtle: set('Green'), butterfly: set('Blue') }
export const CRITTERS: Record<Kind, { name: string; line: string; file: string }> = {
  dragon: { name: 'Kappa', line: 'A dragon, retired from guarding things', file: 'critters/Kappa' },
  turtle: { name: 'Modem', line: 'A turtle who buffers, then arrives', file: 'critters/KappaTurtle' },
  butterfly: { name: 'Lumi', line: 'A butterfly who left the brightness up', file: 'critters/KappaButterfly' },
}
export const NAMES: Record<Who, string> = { dragon: 'Kappa', turtle: 'Modem', butterfly: 'Lumi', cowgirl: 'Reverb' }

/** The model for somebody, as a path inside the site's packs. */
export function modelOf(who: Who, colour = ''): string {
  if (who === 'cowgirl') return 'western/Cowgirl_Pink'
  return colour ? `${CRITTERS[who].file}_${colour}` : CRITTERS[who].file
}
