import type { Happening, Run } from '@kxb/pity-deck/rules'

/** What another player must have done, going by how things stood and how they stand now. Only for show. */
export function differences(before: Run, after: Run): Happening[] {
  const [a, b] = [before.fight, after.fight]
  const out: Happening[] = []
  const more = (now: number, then: number, what: (n: number) => Happening) => {
    if (now > then) out.push(what(now - then))
  }
  more(b.them.guard, a.them.guard, (n) => ({ type: 'guard', who: 'them', n }))
  more(b.them.hype, a.them.hype, (n) => ({ type: 'hype', who: 'them', n }))
  more(b.them.hp, a.them.hp, (n) => ({ type: 'heal', who: 'them', n }))
  more(b.you.static, a.you.static, (n) => ({ type: 'static', who: 'you', n }))
  const stopped = Math.max(0, a.you.guard - b.you.guard)
  const lost = Math.max(0, a.you.hp - b.you.hp)
  if (lost > 0 || stopped > 0) out.push({ type: 'hit', who: 'you', n: lost, stopped })
  more(a.them.hp, b.them.hp, (n) => ({ type: 'zap', who: 'them', n }))
  return out
}
