import styles from './card.module.css'

export function Pause({ stopped, onBack, onLeave }: { stopped: boolean; onBack: () => void; onLeave: () => void }) {
  return (
    <div className={`${styles.shade} font-pixel`}>
      <section className={styles.card} aria-label="Paused">
        <h2 className={styles.head}>{stopped ? 'PAUSED' : 'STILL GOING'}</h2>
        <p className={styles.line}>{stopped ? 'The sun can wait. It has not moved since 1986.' : 'Other people are racing, so this does not stop. Leave, and a bot takes your wheel.'}</p>
        <div className={styles.row}>
          <button type="button" className={styles.main} onClick={onBack} autoFocus>
            BACK TO IT
          </button>
          <button type="button" onClick={onLeave}>
            LEAVE THE RACE
          </button>
        </div>
      </section>
    </div>
  )
}
