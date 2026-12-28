import { BEASTS, LAST_ROOM, type BeastKind } from '../rules'
import { t } from '../german'

/** Words that depend on what happened. */
export const roomName = (room: number) => t('ROOM {n}', { n: room + 1 })

export function howItEnded(by: BeastKind | 'self'): string {
  return by === 'self' ? t('You lay down for a bit.') : t.any(`You were ${BEASTS[by].end}.`)
}

/** What whoever did it has to say. They feel terrible. */
const SORRY: Record<BeastKind | 'self', string> = {
  cube: 'It has left a dent in itself out of respect.',
  cursor: 'It keeps clicking on you, in case that helps.',
  dolphin: 'It has been going round in small circles since.',
  popup: 'It says: OK / CANCEL. Nobody can reach either.',
  bust: 'It is looking somewhere else now. It took a lot.',
  manager: 'He has signed the card. "Best wishes, Management."',
  self: 'Everybody tiptoed out and turned the light down.',
}
export const sorry = (by: BeastKind | 'self') => t.any(SORRY[by])

/** What number nine means to number ten. */
export function company(count: number): string {
  if (count === 0) return t('Nobody is with you yet. That takes a death.')
  if (count === 1) return t('One useless friend is coming along.')
  return t.any(`${['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][count - 2]} useless friends are coming along.`)
}

/** Who is playing: you, and everybody you have been. */
export function guests(count: number): string {
  if (count === 0) return t('1 PLAYER + NO GHOSTS')
  return count === 1 ? t('1 PLAYER + 1 GHOST') : t('1 PLAYER + {n} GHOSTS', { n: count })
}

/** The furthest room, or for somebody who has been all the way: "out, 2 times, in 6 tries at best". */
export function furthest(best: number, outs: number, fewest: number): string {
  if (outs === 0) return t('Furthest: room {n} of {all}', { n: best + 1, all: LAST_ROOM + 1 })
  const slots = { times: outs, n: fewest }
  if (outs === 1) return fewest === 1 ? t('Furthest: out, once, in 1 try at best') : t('Furthest: out, once, in {n} tries at best', slots)
  return fewest === 1 ? t('Furthest: out, {times} times, in 1 try at best', slots) : t('Furthest: out, {times} times, in {n} tries at best', slots)
}
