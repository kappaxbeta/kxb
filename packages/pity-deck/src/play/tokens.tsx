import { WORDS } from '../cards/describe'
import styles from './table.module.css'
import { t } from '../german'

/** Guard, guilt, static and hype on somebody, as chips. Only the ones that are there. */
const MARKS = { guard: '◆', guilt: '♥', static: '⚡', hype: '▲' } as const
type Mark = keyof typeof MARKS

const means = (mark: Mark) => WORDS.find(({ word }) => word.toLowerCase() === mark)?.means

export function Tokens({ on }: { on: Partial<Record<Mark, number>> }) {
  return (
    <span className={styles.tokens}>
      {(Object.keys(MARKS) as Mark[]).map((mark) =>
        on[mark] ? (
          <span key={mark} className={styles.token} data-mark={mark} title={means(mark)}>
            <i aria-hidden="true">{MARKS[mark]}</i>
            {t(`{n} ${mark}`, { n: on[mark] })}
          </span>
        ) : null,
      )}
    </span>
  )
}
