import { itemOf } from '../village'
import type { Desk, Hud } from './desk'
import { ItemIcon } from './item-icon'
import styles from './hud.module.css'

/** The pockets along the bottom: tap one to hold it, tap it again to put it away. */
export function Pockets({ hud, desk }: { hud: Hud; desk: Desk }) {
  const held = hud.hand === null ? null : hud.pockets[hud.hand]
  return (
    <div className={styles.pockets}>
      {held && <p className={styles.held}>{itemOf(held.item)?.name} in hand</p>}
      <div className={styles.slots} role="toolbar" aria-label="Pockets">
        {hud.pockets.map((slot, index) => (
          <button
            key={index}
            type="button"
            className={styles.slot}
            disabled={!slot}
            aria-pressed={hud.hand === index}
            aria-label={slot ? `${itemOf(slot.item)?.name}, ${slot.count}` : 'Empty pocket'}
            onClick={() => desk.hold(index)}
          >
            {slot && <ItemIcon item={slot.item} className={styles.icon} />}
            {slot && slot.count > 1 && <b>{slot.count}</b>}
          </button>
        ))}
      </div>
    </div>
  )
}
