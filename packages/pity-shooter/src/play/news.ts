import { mine, type Session } from '../net'
import { called, t } from '../german'
import { BOOSTER_NAMES, isBooster, ARSENAL, type Cue, type WeaponKind } from '../rules'
import { THINGS, tintOf } from '../scene'

/**
 * What the HUD says out loud, out of what just happened.
 *
 * Three kinds: a line in the feed when anybody dies, a big word in the middle
 * when it is about you, and a hit - the tick on the crosshair, or the arc that
 * points at whoever is shooting you.
 */

export type Line = { id: number; by: string; byTint: string; who: string; whoTint: string; weapon: WeaponKind; head: boolean }
export type Word = { id: number; text: string; small: string | null; tint: string }
export type Tick = { id: number; head: boolean; kill: boolean }
export type Sting = { id: number; angle: number }

export type News = { feed: Line[]; word: Word | null; tick: Tick | null; stings: Sting[] }
export const noNews = (): News => ({ feed: [], word: null, tick: null, stings: [] })

const RUNS: Record<number, string> = { 2: 'DOUBLE', 3: 'TRIPLE', 4: 'RUDE', 5: 'MERCILESS', 7: 'HAVE SOME PITY' }

let serial = 0
const next = () => (serial += 1)

/** The news after these cues, or the same object if none of them were any. */
export function report(news: News, session: Session, cues: readonly Cue[]): News {
  let after = news
  const { match, me } = session
  const you = mine(session)
  const own = (id: string) => session.playing && id === me.id
  // Yourself stays YOU in here: the HUD looks for that line, and says it in the reader's language.
  const nameOf = (id: string) => {
    const fighter = match.fighters.get(id)
    return own(id) ? 'YOU' : called((fighter?.name ?? 'SOMEONE').toUpperCase(), fighter?.isBot)
  }
  for (const cue of cues) {
    if (cue.type === 'died') {
      const line: Line = {
        id: next(),
        by: cue.by === cue.who ? '' : nameOf(cue.by),
        byTint: tintOf(cue.by, own(cue.by)),
        who: nameOf(cue.who),
        whoTint: tintOf(cue.who, own(cue.who)),
        weapon: cue.weapon,
        head: cue.head,
      }
      after = { ...after, feed: [...after.feed.slice(-4), line] }
      if (own(cue.by) && !own(cue.who)) {
        const run = you?.tally.streak ?? 1
        after = {
          ...after,
          tick: { id: next(), head: cue.head, kill: true },
          word: {
            id: next(),
            text: t.any(RUNS[run] ?? (cue.head ? 'BETWEEN THE EYES' : 'GOT THEM')),
            small: `${nameOf(cue.who)} · ${t.any(ARSENAL[cue.weapon].name)}`,
            tint: line.whoTint,
          },
        }
      }
    } else if (cue.type === 'hurt' && own(cue.by) && !own(cue.to)) {
      if (!after.tick?.kill || after.tick.id < serial) after = { ...after, tick: { id: next(), head: cue.head, kill: false } }
    } else if (cue.type === 'hurt' && own(cue.to) && you) {
      const from = match.fighters.get(cue.by)?.body
      if (!from || cue.by === cue.to) continue
      const angle = you.yaw - Math.atan2(you.body.x - from.x, you.body.z - from.z)
      after = { ...after, stings: [...after.stings.slice(-3), { id: next(), angle }] }
    } else if (cue.type === 'took' && own(cue.who)) {
      const text = isBooster(cue.kind) ? BOOSTER_NAMES[cue.kind] : ARSENAL[cue.kind].name
      after = { ...after, word: { id: next(), text: t.any(text), small: t.any(SAYS[cue.kind] ?? '') || null, tint: THINGS[cue.kind] } }
    } else if (cue.type === 'arrived' && own(cue.who) && cue.gift) {
      after = { ...after, word: { id: next(), text: t('PITY'), small: t.any(cue.gift), tint: THINGS.heart } }
    } else if (cue.type === 'started') {
      after = {
        ...noNews(),
        word: { id: next(), text: t('FIGHT'), small: t('first to {n}', { n: match.settings.target }), tint: '#ffffff' },
      }
    }
  }
  return after
}

const SAYS: Partial<Record<string, string>> = {
  overdrive: 'double damage',
  haste: 'half as fast again',
  wings: 'jump off the air, twice',
  shield: 'fifty to break first',
  heart: 'fifty back',
  scatter: 'close. very close.',
  rail: 'one line, one person',
  lobber: 'over the hill',
}
