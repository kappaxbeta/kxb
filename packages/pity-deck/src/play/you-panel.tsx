import { CROWD_FULL, incoming } from '../rules'
import { Bar } from './bar'
import type { Desk } from './desk'
import { Pops } from './pops-layer'
import styles from './table.module.css'
import { Tokens } from './tokens'
import type { View } from './view'
import { t } from '../german'

/** You: health, what is on you, and how close the crowd is to throwing something. */
export function YouPanel({ view, desk }: { view: View; desk: Desk }) {
  const { you } = view.run.fight
  const coming = view.busy ? 0 : Math.max(0, incoming(view.run) - you.guard)
  return (
    <section className={styles.you} data-at="you" aria-label={t('You')}>
      <Bar tone="you" label={t('You')} value={you.hp} max={you.max} ghost={coming} />
      <Bar tone="pity" label={t('Crowd pity')} value={Math.min(you.pity, CROWD_FULL)} max={CROWD_FULL} />
      <Tokens on={{ guard: you.guard, static: you.static, hype: you.hype }} />
      <Pops view={view} desk={desk} who="you" />
    </section>
  )
}
