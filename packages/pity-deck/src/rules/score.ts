import { DIGNITY, type Run } from './state'
import { t } from '../german'

/**
 * A rival beaten is a thousand. Dignity only counts if you get to the end,
 * because dignity is what you were supposed to be spending.
 */
export function scoreOf(run: Run): number {
  const beaten = run.rung + (run.stage.at === 'champion' ? 1 : 0)
  const poise = run.stage.at === 'champion' ? run.dignity * 500 : 0
  return beaten * 1000 + poise
}

export function verdict(run: Run): string {
  if (run.stage.at === 'champion') {
    if (run.dignity === DIGNITY) return t('You never lost once. Nobody feels sorry for you at all.')
    if (run.dignity === 1) return t('You lost four times and won. That is the whole idea.')
    return t('The sun went down. Everybody is very proud, and a little relieved.')
  }
  if (run.rung === 0) return t('Beaten by a plastic palm. It is telling the other palms to be nice.')
  if (run.rung < 3) return t('You did not make it out of the mall. It happens. There are benches.')
  if (run.rung < 6) return t('Lost at Ocean Plaza. Somebody will call you back. They will not.')
  if (run.rung < 8) return t('So close to the sunset that you got a tan.')
  return t('The sun beat you, and it has not stopped apologising.')
}
