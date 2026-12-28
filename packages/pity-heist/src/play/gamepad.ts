import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'
import type { Desktop } from './crew'

type Doing = { over: HTMLElement; read: () => Desktop; walk: (x: number, y: number) => void; tap: (x: number, y: number) => void }

/** The second stick is only for Eyes, who points things out to the others. */
export const padSheet = ({ over, read, walk, tap }: Doing): Sheet => ({
  game: 'pity-heist',
  title: 'Pity Heist',
  playing: () => read().view?.phase === 'night' && read().view?.jobs != null,
  sticks: { move: { says: t('Creep, or push it all the way to walk'), takes: walk }, look: { says: t('Look for something to point at, as Eyes') } },
  actions: [
    { says: t('Put down what you carry'), on: 'b', key: 'KeyE' },
    { says: t('Point it out to everybody, as Eyes'), on: 'a', id: 'point', points: true },
  ],
  pointing: () => (read().view?.jobs?.includes('eyes') ? { over, by: 'look', pressed: tap } : null),
})
