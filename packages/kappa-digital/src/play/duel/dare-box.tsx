import type { Desk } from '../desk'
import hud from '../hud.module.css'
import { Window } from '../window'
import type { Dare } from './bout'

/** Somebody would like a fight, or we would. */
export function DareBox({ desk, dare }: { desk: Desk; dare: Dare }) {
  return (
    <Window title="challenge.exe" className={hud.talk}>
      <p className={hud.line}>{dare.ours ? `Waiting for ${dare.name} to say yes.` : `${dare.name} wants to fight you. With cards. Whoever loses gets the better present.`}</p>
      <div className={hud.answers}>
        {!dare.ours && (
          <button type="button" onClick={() => desk.duels.answer(true)}>
            BRING IT ON
          </button>
        )}
        <button type="button" onClick={() => desk.duels.answer(false)}>
          {dare.ours ? 'NEVER MIND' : 'I AM A LOVER, NOT A FIGHTER'}
        </button>
      </div>
    </Window>
  )
}
