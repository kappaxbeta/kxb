import { faceOf } from '../cards'
import { Card } from './card'
import styles from './screens.module.css'
import { t } from '../german'

/** Cards to pick one of. `kept` is the one already picked, where it stays on show. */
export function Offer({ ids, kept, onTake }: { ids: readonly string[]; kept?: string | null; onTake: (id: string) => void }) {
  return (
    <div className={styles.offer}>
      {ids.map((id, i) => {
        const face = faceOf(id)
        return (
          <button
            key={id}
            type="button"
            className={styles.pick}
            style={{ '--i': i } as React.CSSProperties}
            disabled={kept != null}
            data-kept={kept === id || undefined}
            onClick={() => onTake(id)}
          >
            <Card face={face} />
            <span className={styles.quip}>{t.any(face.quip)}</span>
          </button>
        )
      })}
    </div>
  )
}
