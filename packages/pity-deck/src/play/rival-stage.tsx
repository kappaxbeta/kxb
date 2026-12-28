import type { Mood } from '../art/feelings'
import { Figure } from '../art/figure'
import { nextTurn, rivalOf } from '../rules'
import { Bar } from './bar'
import type { Desk } from './desk'
import { Intent } from './intent'
import { Pops } from './pops-layer'
import styles from './table.module.css'
import { Tokens } from './tokens'
import type { View } from './view'
import { t } from '../german'

export function moodOf({ run, wince }: View): Mood {
  const { them, you } = run.fight
  if (you.hp <= 0 || run.stage.at === 'lost' || run.stage.at === 'over') return 'sorry'
  if (wince || them.hp < them.max * 0.28) return 'hurt'
  return nextTurn(run).moves.some((move) => move.do === 'hit') ? 'cross' : 'calm'
}

/** The rival, what it says, what it has left and what it is about to do. */
export function RivalStage({ view, desk }: { view: View; desk: Desk }) {
  const { run, says } = view
  const { them } = run.fight
  const rival = rivalOf(run)
  return (
    <section className={styles.rival} aria-label={t.any(rival.name)}>
      <Intent run={run} />
      <div className={styles.figureBox}>
        <div className={styles.shadow} />
        <div className={styles.float}>
          <div data-at="them" className={styles.figure} data-down={them.hp <= 0 || undefined}>
            <Figure key={rival.id} id={rival.id} mood={moodOf(view)} />
          </div>
        </div>
        <Pops view={view} desk={desk} who="them" />
      </div>
      <p className={styles.says} data-on={says !== null || undefined} aria-live="polite">
        {says?.text}
      </p>
      <div className={styles.plate}>
        <Bar tone="them" label={t.any(rival.name)} value={them.hp} max={them.max} ghost={them.static} />
        <Tokens on={{ guard: them.guard, guilt: them.guilt, static: them.static, hype: them.hype }} />
      </div>
    </section>
  )
}
