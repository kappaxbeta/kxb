import type { Happening } from '../rules'
import type { Pop } from './view'
import { t } from '../german'

/** What floats up when something happens, if anything does. */
export function popFor(what: Happening): Omit<Pop, 'id'>[] {
  switch (what.type) {
    case 'hit': {
      const out: Omit<Pop, 'id'>[] = []
      if (what.stopped > 0) out.push({ who: what.who, text: t('{n} blocked', { n: what.stopped }), tone: 'block' })
      if (what.n > 0) out.push({ who: what.who, text: `-${what.n}`, tone: 'hit' })
      if (out.length === 0) out.push({ who: what.who, text: t('too guilty'), tone: 'block' })
      return out
    }
    case 'zap':
      return [{ who: what.who, text: t('-{n} static', what), tone: 'odd' }]
    case 'guard':
      return [{ who: what.who, text: t('+{n} guard', what), tone: 'block' }]
    case 'guilt':
      return [{ who: 'them', text: t('+{n} guilt', what), tone: 'odd' }]
    case 'static':
      return [{ who: what.who, text: t('+{n} static', what), tone: 'odd' }]
    case 'hype':
      return [{ who: what.who, text: t('+{n} hype', what), tone: 'good' }]
    case 'heal':
      return [{ who: what.who, text: `+${what.n}`, tone: 'good' }]
    case 'nerve':
      return [{ who: 'you', text: what.n === 1 ? t('+1 nerve') : t('+{n} nerve', what), tone: 'good' }]
    case 'junk':
      return [{ who: 'you', text: what.n > 1 ? t('{n} flyers in your deck', what) : t('1 flyer in your deck'), tone: 'odd' }]
    default:
      return []
  }
}
