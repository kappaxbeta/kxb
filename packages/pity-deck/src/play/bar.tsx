import styles from './table.module.css'

/** A bar with its number on it. `ghost` is what is about to go. */
export function Bar({ value, max, tone, label, ghost = 0 }: { value: number; max: number; tone: 'them' | 'you' | 'pity'; label: string; ghost?: number }) {
  const share = (n: number) => `${Math.max(0, Math.min(1, n / max)) * 100}%`
  return (
    <span className={styles.bar} data-tone={tone} role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <span className={styles.barFill} style={{ width: share(value) }} />
      {ghost > 0 && <span className={styles.barGhost} style={{ left: share(value - ghost), width: share(Math.min(ghost, value)) }} />}
      <span className={styles.barText}>
        <span>{label}</span>
        <span>
          {value}/{max}
        </span>
      </span>
    </span>
  )
}
