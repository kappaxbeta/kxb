import type { BeastKind, Run, Spot } from '../rules'
import { EMPTY, type Shelf } from './shelf'

/** What the screens read: a still copy, replaced whole whenever anything in it changes. */
export interface View {
  screen: 'cover' | 'play'
  run: Run
  shelf: Shelf
  /** A run to go on with. */
  saved: Run | null
  /** Whoever is being looked at. */
  look: { kind: BeastKind; at: Spot } | null
  panel: 'menu' | 'help' | null
  /** The end of a room, or of you, has been watched and may be talked about. */
  card: boolean
  /** Which floor's name is across the screen. */
  title: number | null
  muted: boolean
  /** Ghosts who left to make room, told once. */
  movedOn: number | null
}

export const first = (run: Run): View => ({ screen: 'cover', run, shelf: EMPTY, saved: null, look: null, panel: null, card: false, title: null, muted: false, movedOn: null })
