/**
 * Which button of a gamepad does what, where the author has a view on it.
 *
 * Every game and every level is played with a pad without a word about it here:
 * the host puts each action on a button of its own accord. This block is for an
 * author who wants one somewhere else, and names only what differs:
 *
 *     "pad": { "open": "y", "Space": "rb" }
 *
 * The left side is what the action is called: for a key a level binds that is its
 * `does`, for everything else the key it stands for (`Space` is the jump). The
 * parser does not check it against anything, because a cartridge's actions are in
 * code this package cannot see; a name nobody answers to moves nothing. The right
 * side is a place on a standard pad and not what is printed there, which every
 * maker does differently.
 *
 * It is a suggestion. The host may have a rule of its own, and the player always
 * has the last word.
 */
export const PAD_PLACES = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right'] as const
export type PadPlace = (typeof PAD_PLACES)[number]
export type XpPad = Readonly<Record<string, PadPlace>>

/** More than any pad has buttons, and far short of a file somebody is hiding something in. */
export const MAX_PAD_MOVES = 32
const MAX_ACTION = 64

export const isPadPlace = (value: unknown): value is PadPlace => PAD_PLACES.includes(value as PadPlace)

export function readPad(raw: unknown, at: string, problems: { at: string; message: string }[]): XpPad | undefined {
  if (raw === undefined) return undefined
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    problems.push({ at, message: 'not an object' })
    return undefined
  }
  const entries = Object.entries(raw)
  if (entries.length > MAX_PAD_MOVES) {
    problems.push({ at, message: `${entries.length} buttons moved, over the ${MAX_PAD_MOVES} limit` })
    return undefined
  }
  const taken = new Map<PadPlace, string>()
  const out: Record<string, PadPlace> = {}
  for (const [action, place] of entries) {
    if (action.trim() === '' || action.length > MAX_ACTION) {
      problems.push({ at, message: `an action is named in 1 to ${MAX_ACTION} characters` })
    } else if (!isPadPlace(place)) {
      problems.push({ at: `${at}.${action}`, message: `expected one of ${PAD_PLACES.join(', ')}` })
    } else if (taken.has(place)) {
      problems.push({ at: `${at}.${action}`, message: `${place} is already "${taken.get(place)}"` })
    } else {
      taken.set(place, action)
      out[action] = place
    }
  }
  // Silence says the same, so an empty block is left off.
  return Object.keys(out).length > 0 ? out : undefined
}
