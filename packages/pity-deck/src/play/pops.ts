import type { Happening } from '../rules'
import type { Pop } from './view'

/** What floats up when something happens, if anything does. */
export function popFor(what: Happening): Omit<Pop, 'id'>[] {
  switch (what.type) {
    case 'hit': {
      const out: Omit<Pop, 'id'>[] = []
      if (what.stopped > 0) out.push({ who: what.who, text: `${what.stopped} blocked`, tone: 'block' })
      if (what.n > 0) out.push({ who: what.who, text: `-${what.n}`, tone: 'hit' })
      if (out.length === 0) out.push({ who: what.who, text: 'too guilty', tone: 'block' })
      return out
    }
    case 'zap':
      return [{ who: what.who, text: `-${what.n} static`, tone: 'odd' }]
    case 'guard':
      return [{ who: what.who, text: `+${what.n} guard`, tone: 'block' }]
    case 'guilt':
      return [{ who: 'them', text: `+${what.n} guilt`, tone: 'odd' }]
    case 'static':
      return [{ who: what.who, text: `+${what.n} static`, tone: 'odd' }]
    case 'hype':
      return [{ who: what.who, text: `+${what.n} hype`, tone: 'good' }]
    case 'heal':
      return [{ who: what.who, text: `+${what.n}`, tone: 'good' }]
    case 'nerve':
      return [{ who: 'you', text: `+${what.n} nerve`, tone: 'good' }]
    case 'junk':
      return [{ who: 'you', text: `${what.n} flyer${what.n > 1 ? 's' : ''} in your deck`, tone: 'odd' }]
    default:
      return []
  }
}
