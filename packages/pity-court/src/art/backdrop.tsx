import styles from './backdrop.module.css'

/**
 * The courthouse: columns, because it is a court, in front of a slatted sun
 * going down over a chequered floor, because it is this one.
 *
 * The cover goes without the columns: white marble is a poor thing to print on.
 *
 * It holds still. People are reading and typing in front of it, on phones that
 * have an evening to get through.
 */
export function Backdrop({ columns }: { columns: boolean }) {
  return (
    <div className={styles.room} aria-hidden="true">
      <div className={styles.sun} />
      <div className={styles.floor}>
        <div className={styles.tiles} />
      </div>
      {columns && (
        <>
          <div className={styles.roof} />
          <Column side="left" />
          <Column side="right" />
        </>
      )}
    </div>
  )
}

function Column({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={styles.column} data-side={side}>
      <span className={styles.top} />
      <span className={styles.shaft} />
      <span className={styles.foot} />
    </div>
  )
}
