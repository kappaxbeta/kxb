import styles from './cards.module.css'
import type { Desk } from './desk'
import { GhostFace } from './ghost-face'
import { Pane } from './pane'
import type { View } from './view'
import { t } from '../german'

/** Out, all of you. The ghosts go too: they were only ever waiting for one of you to manage it. */
export function OutCard({ view, desk }: { view: View; desk: Desk }) {
  const { run, shelf } = view
  const { ghosts, no } = run
  return (
    <div className={styles.over}>
      <Pane title={t('EXIT.EXE')} label={t('You got out')} className={styles.card}>
        <h3>{t('YOU ALL GOT OUT')}</h3>
        <p>
          {no === 1 ? t('On the first try. Nobody had to die, which is a little lonely.') : t('It took {n} tries. The Manager is holding the door.', { n: no })}
        </p>
        {ghosts.length > 0 && (
          <>
            <div className={styles.parade}>
              {ghosts.map((ghost) => (
                <GhostFace key={ghost.no} habit={ghost.habit} className={styles.small2} />
              ))}
            </div>
            <p className={styles.small}>{ghosts.length === 1 ? t('Your ghost is free to go. They hang about for a bit anyway.') : t('Your ghosts are free to go. They hang about for a bit anyway.')}</p>
          </>
        )}
        <p className={styles.small}>
          {shelf.outs === 1 ? t('Out once so far. Fewest tries: {n}.', { n: shelf.fewest }) : t('Out {times} times so far. Fewest tries: {n}.', { times: shelf.outs, n: shelf.fewest })}
        </p>
        <div className={styles.row}>
          <button type="button" className={styles.main} autoFocus onClick={desk.start}>
            {t('FROM THE TOP')}
          </button>
          <button type="button" onClick={desk.toCover}>
            {t('COVER')}
          </button>
        </div>
      </Pane>
    </div>
  )
}
