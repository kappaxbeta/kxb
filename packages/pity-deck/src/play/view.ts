import { begin, type Run } from '../rules'
import { EMPTY, type Shelf } from './shelf'

/** A number floating off somebody. */
export interface Pop {
  id: number
  who: 'you' | 'them'
  text: string
  tone: 'hit' | 'block' | 'good' | 'odd'
}

export interface Said {
  id: number
  text: string
}

/** Everything the screen draws, in one value. A new one for every change. */
export interface View {
  /** The box is still shut. */
  cover: boolean
  /** The run as it looks right now, which may be a few blows behind the truth. */
  run: Run
  /** A run that was left half way, for the cover to offer. */
  saved: Run | null
  /** The rival is moving, or something is being settled: hands off. */
  busy: boolean
  says: Said | null
  /** One line in the middle: what the crowd threw, why a card will not go. */
  tells: Said | null
  /** The name of an act, on the way into it. */
  title: number | null
  pops: readonly Pop[]
  wince: boolean
  panel: 'deck' | 'help' | 'tidy' | null
  shelf: Shelf
  muted: boolean
}

/** The same for everybody, so what the server draws and what the browser first draws agree. */
export const FIRST: View = {
  cover: true,
  run: begin(1),
  saved: null,
  busy: false,
  says: null,
  tells: null,
  title: null,
  pops: [],
  wince: false,
  panel: null,
  shelf: EMPTY,
  muted: false,
}
