/** Who lives down there. How each of them thinks is ./plans; this is what they are. */
export const BEAST_KINDS = ['cube', 'cursor', 'dolphin', 'popup', 'bust', 'manager'] as const
export type BeastKind = (typeof BEAST_KINDS)[number]

export interface BeastFacts {
  name: string
  hp: number
  /** What it takes out of a room's budget. */
  cost: number
  /** One line, for whoever presses on it. */
  does: string
  /** How it says you went down. */
  end: string
}

export const BEASTS: Record<BeastKind, BeastFacts> = {
  cube: { name: 'Jelly Cube', hp: 2, cost: 2, does: 'Slow. Shuffles up to you and leans.', end: 'leaned on by a jelly cube' },
  cursor: { name: 'Lost Cursor', hp: 1, cost: 2, does: 'Moves and clicks on the diagonal only.', end: 'clicked twice' },
  dolphin: { name: 'Lobby Dolphin', hp: 2, cost: 3, does: 'Lines up, then goes all the way across.', end: 'run over by a dolphin' },
  popup: { name: 'Pop-up', hp: 1, cost: 2, does: 'Comes close, counts down and goes off.', end: 'closed by a pop-up' },
  bust: { name: 'Marble Bust', hp: 2, cost: 3, does: 'Never moves. Looks along a whole line.', end: 'looked at by a bust' },
  manager: { name: 'The Manager', hp: 26, cost: 0, does: 'Would like a word.', end: 'spoken to by the Manager' },
}
