import { Emblem } from '../art/emblem'
import { FACES, type Card } from '../cases'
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
        <b>{name}</b>
        <span>{does}</span>
        {onPlay && <em>{open ? 'PLAY IT' : when === 'voting' ? 'FOR THE VOTE' : 'NOT NOW'}</em>}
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
