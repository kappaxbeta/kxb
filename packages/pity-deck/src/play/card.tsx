import { Emblem } from '../art/emblem'
import type { Face, Kind } from '../cards'
import { lines, type Now } from '../cards/describe'
import styles from './card.module.css'
import { t } from '../german'

export const KIND_NAMES: Record<Kind, string> = {
  starter: 'BASIC',
  plain: 'ORDINARY',
  sorry: 'SORRY',
  'so-sorry': 'SO SORRY',
  heartbroken: 'HEARTBROKEN',
  crowd: 'FROM THE CROWD',
  junk: 'JUNK',
}

/** The numbers are what is read first, so they are what is heavy. */
const Weighed = ({ text }: { text: string }) =>
  text.split(/(\d+)/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))

/**
 * One card, everywhere a card is drawn. Its size is `--w` from whoever holds
 * it, and everything on it is a share of that.
 */
export function Card({ face, now, dim }: { face: Face; now?: Now; dim?: boolean }) {
  return (
    <span className={styles.card} data-kind={face.kind} data-dim={dim || undefined}>
      <span className={styles.head}>
        <span className={styles.cost} aria-label={t('costs {n}', { n: face.cost })}>
          {face.cost}
        </span>
        <span className={styles.name}>{t.any(face.name)}</span>
      </span>
      <span className={styles.art}>
        <Emblem id={face.id} />
      </span>
      <span className={styles.lines}>
        {lines(face, now).map((line) => (
          <span key={line}>
            <Weighed text={line} />
          </span>
        ))}
      </span>
      <span className={styles.kind}>{t.any(KIND_NAMES[face.kind])}</span>
    </span>
  )
}
