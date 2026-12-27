import { BEASTS, type BeastKind } from '../rules'

/** Words that depend on what happened. */
export const roomName = (room: number) => `ROOM ${room + 1}`

export function howItEnded(by: BeastKind | 'self'): string {
  return by === 'self' ? 'You lay down for a bit.' : `You were ${BEASTS[by].end}.`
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
export const sorry = (by: BeastKind | 'self') => SORRY[by]

/** What number nine means to number ten. */
export function company(count: number): string {
  if (count === 0) return 'Nobody is with you yet. That takes a death.'
  if (count === 1) return 'One useless friend is coming along.'
  return `${['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][count - 2]} useless friends are coming along.`
}

/** For somebody who has been all the way: "out, 2 times, in 6 tries at best". */
export const wentOut = (outs: number, fewest: number): string =>
  `out, ${outs === 1 ? 'once' : `${outs} times`}, in ${fewest} ${fewest === 1 ? 'try' : 'tries'} at best`
