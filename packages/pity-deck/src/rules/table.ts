import { copy, type Run } from './state'

/** Something that happened, for whoever draws it or makes a noise. */
export type Happening =
  | { type: 'fight' }
  | { type: 'turn' }
  | { type: 'draw' }
  | { type: 'shuffle' }
  | { type: 'play'; id: string }
  | { type: 'hit'; who: 'you' | 'them'; n: number; stopped: number }
  | { type: 'guard'; who: 'you' | 'them'; n: number }
  | { type: 'guilt'; n: number }
  | { type: 'static'; who: 'you' | 'them'; n: number }
  | { type: 'zap'; who: 'you' | 'them'; n: number }
  | { type: 'hype'; who: 'you' | 'them'; n: number }
  | { type: 'heal'; who: 'you' | 'them'; n: number }
  | { type: 'nerve'; n: number }
  | { type: 'junk'; n: number }
  | { type: 'crowd'; id: string }
  | { type: 'move'; name: string }
  | { type: 'late' }
  | { type: 'won' }
  | { type: 'lost'; lay: boolean }
  /** Cards to choose from are on the table. */
  | { type: 'offer' }
  | { type: 'took'; id: string }
  | { type: 'over' }
  | { type: 'champion' }

/** One happening, and what the run looked like right after it. */
export interface Beat {
  what: Happening
  run: Run
}

/**
 * A run being played, and the list of what happened to it.
 *
 * The rules change `run` and call `note`; a screen plays the beats back in
 * time, each with its own picture of the run, so a fight that is over in a
 * microsecond is still watched blow by blow. A bot does not listen, and then
 * nothing is copied.
 */
export class Table {
  readonly beats: Beat[] = []

  constructor(
    readonly run: Run,
    private readonly listening = true,
  ) {}

  note(what: Happening) {
    if (this.listening) this.beats.push({ what, run: copy(this.run) })
  }
}
