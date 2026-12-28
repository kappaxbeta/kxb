import { called, t } from '../german'
import { LOOT, type Night } from '../night'
import type { Cue, Heist, Job } from '../rules'

/** Everything anybody says. The guards mean every word of it. */

export const JOB_NAMES: Record<Job, string> = { eyes: 'EYES', keys: 'KEYS', hands: 'HANDS' }
export const JOB_LINES: Record<Job, string> = {
  eyes: 'You see guards through walls, and where they walk next. Tap the floor to point.',
  keys: 'Stand at a red door for two seconds and it opens.',
  hands: 'Walk up to loot to lift it, then carry it to the green mat. Slowly.',
}

const SORRY = [
  'Oh no. Oh, I am so sorry. Biscuit?',
  'I hate this part. Here, it has chocolate on it.',
  'You were doing so well! Mind the step.',
  'My mum would be furious with me. Biscuit?',
  'Rules are rules. These are homemade, though.',
  'I did not want to look. I looked. Sorry.',
] as const
const BYE = ['Get home safe, love.', 'Take one for the road.', 'You did not see me crying.', 'Same time tomorrow?', 'Wrap up, it is cold out.'] as const
const HMM = ['Hello?', 'Is somebody there?', 'Hm?', 'Please be a cat.'] as const

const one = (from: readonly string[], by: number): string => t.any(from[Math.abs(Math.round(by)) % from.length])
export const sorry = (heist: Heist, guard: number): string => one(SORRY, heist.seed + heist.alert * 3 + guard)
export const bye = (heist: Heist, guard: number): string => one(BYE, heist.seed + heist.biscuits + guard)
export const hmm = (heist: Heist): string => one(HMM, heist.clock)

/** One line for everybody about something that happened, or nothing if it speaks for itself. */
export function headline(cue: Cue, heist: Heist, night: Night, me: string): string | null {
  // About you and about anybody else are two sentences: in German the verb is not the same.
  const about = (id: string, did: string) =>
    id === me ? t.any(`You ${did}`) : t.any(`{name} ${did}`, { name: called(heist.thieves.find((thief) => thief.id === id)?.name ?? t('Somebody')) })
  const loot = (bag: number) => LOOT[night.loot[bag]?.kind ?? 'vase'].name
  switch (cue.type) {
    case 'began':
      return t('Quiet now. Stay together.')
    case 'opened':
      return t('A door is open.')
    case 'lifted':
      return about(cue.who, `picked up ${loot(cue.bag)}.`)
    case 'banked':
      return t.any(`${loot(cue.bag).replace(/^./, (letter) => letter.toUpperCase())} is in the van.`)
    case 'caught':
      return about(cue.who, 'got caught. The guards are paying more attention.')
    case 'freed':
      return about(cue.who, 'got a biscuit.')
    case 'alarm':
      return cue.why === 'dawn' ? t('It is dawn. Everybody out!') : t('They finally rang somebody. Everybody out!')
    default:
      return null
  }
}

export function verdict(heist: Pick<Heist, 'ending' | 'biscuits' | 'bank'>, won: boolean, everybodyOut: boolean): { title: string; line: string } {
  if (heist.ending === 'alone') return { title: t('CALLED OFF'), line: t('It takes two to rob a museum. Everybody else went home.') }
  if (won && heist.biscuits === 0) return { title: t('LIKE GHOSTS'), line: t('Nobody saw you. The guards will be so proud when they work it out.') }
  if (won && !everybodyOut) return { title: t('GOT IT, MOSTLY'), line: t('The loot is out. Whoever is still inside is being made breakfast.') }
  if (won) return { title: t('GOT AWAY'), line: t('The guards waved.') }
  if (heist.bank > 0) return { title: t('NOT QUITE'), line: t('They say you can keep what you got. They feel awful about the rest.') }
  return { title: t('EMPTY-HANDED'), line: t('The museum has sent a card. Everybody signed it.') }
}
