import type { Sheet } from '@kxb/gamepad'
import { t } from '../german'

/** Everything here is a button on the screen, so a pad needs nothing but a way round them. */
export const padSheet = (): Sheet => ({ game: 'xoin', title: t('Xoin market'), actions: [] })
