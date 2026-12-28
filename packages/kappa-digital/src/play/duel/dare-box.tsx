import { t } from '../../german'
import type { Desk } from '../desk'
import hud from '../hud.module.css'
import { Window } from '../window'
import type { Dare } from './bout'

/** Somebody would like a fight, or we would. */
export function DareBox({ desk, dare }: { desk: Desk; dare: Dare }) {
  return (
    <Window title={t('challenge.exe')} className={hud.talk}>
      <p className={hud.line}>{dare.ours ? t('Waiting for {name} to say yes.', { name: dare.name }) : t('{name} wants to fight you. With cards. Whoever loses gets the better present.', { name: dare.name })}</p>
      <div className={hud.answers}>
        {!dare.ours && (
          <button type="button" onClick={() => desk.duels.answer(true)}>
            {t('BRING IT ON')}
          </button>
        )}
        <button type="button" onClick={() => desk.duels.answer(false)}>
          {dare.ours ? t('NEVER MIND') : t('I AM A LOVER, NOT A FIGHTER')}
        </button>
      </div>
    </Window>
  )
}
