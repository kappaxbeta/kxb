import { Emblem } from '../art/emblem'
import { FACES, type Card } from '../cases'
import { t } from '../german'
import styles from './sympathy-card.module.css'

/** One sympathy card, face up. Where it can be played it is a button; otherwise it is a picture of one. */
export function SympathyCard({ card, open, onPlay, wide }: { card: Card; open?: boolean; onPlay?: () => void; wide?: boolean }) {
  const { name, does, when } = FACES[card]
  const inside = (
    <>
      <span className={styles.picture}>
        <Emblem card={card} />
      </span>
      <span className={styles.words}>
        <b>{t.any(name)}</b>
        <span>{t.any(does)}</span>
        {onPlay && <em>{open ? t('PLAY IT') : when === 'voting' ? t('FOR THE VOTE') : t('NOT NOW')}</em>}
      </span>
    </>
  )
  if (!onPlay) return <div className={styles.card} data-card={card} data-wide={wide || undefined}>{inside}</div>
  return (
    <button type="button" className={styles.card} data-card={card} data-wide={wide || undefined} disabled={!open} onClick={onPlay}>
      {inside}
    </button>
  )
}
