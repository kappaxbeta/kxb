import type { Dir, Room } from '../rules'
import { EMPTY, type Shelf } from './shelf'

/** What the screens read: a still copy, replaced whole whenever anything in it changes. */
export interface View {
  screen: 'cover' | 'play'
  room: Room
  /** How many of them have hold of somebody, and how many there are. */
  held: number
  shelf: Shelf
  /** Tilts so far in this one, and whether somebody was asked. The shelf is already at the next one when it is solved. */
  turns: number
  asked: boolean
  solved: boolean
  /** It has been watched, and may be talked about. */
  card: boolean
  panel: 'menu' | 'help' | null
  /** What came of asking: a way to lean, or how many tilts to take back. */
  advice: { lean: Dir } | { back: number } | null
  /** Something that has just happened and is worth a word. */
  news: string | null
  muted: boolean
}

export const first = (room: Room): View => ({ screen: 'cover', room, held: 0, shelf: EMPTY, turns: 0, asked: false, solved: false, card: false, panel: null, advice: null, news: null, muted: false })
