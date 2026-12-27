import type { Crime } from '../crime'
import { HOME } from './home'
import { KITCHEN } from './kitchen'
import { OFFICE } from './office'
import { OUTSIDE } from './outside'
import { STRANGE } from './strange'

/**
 * Everything on the books. A case travels as its place in this list, so two
 * versions of the game in one room would read out different charges; a new one
 * goes at the end of its own file and nobody minds.
 */
export const CRIMES: readonly Crime[] = [...KITCHEN, ...OFFICE, ...OUTSIDE, ...HOME, ...STRANGE]
