import { t } from '../german'
import styles from './cards.module.css'
import type { Desk } from './desk'
import { Pane } from './pane'
import type { View } from './view'

/** The menu, and the page that says how it works. */
export function MenuPane({ view, desk }: { view: View; desk: Desk }) {
  if (view.panel === 'help') {
    return (
      <div className={styles.over}>
        <Pane title={t('HOW.TXT')} label={t('How it works')} className={`${styles.card} ${styles.wide}`} onClose={() => desk.turnTo(null)}>
          <p>{t('Swipe, or use the arrow keys. The room tilts, and everybody slides until something stops them.')}</p>
          <p>{t('Whoever comes to rest next to somebody holds on, and from then on they slide as one. When all of them are one huddle, nobody is alone and the room is done.')}</p>
          <p>{t('Every room has a way, and somebody has checked. PITY shows you the next tilt, or how many to take back.')}</p>
          <p className={styles.small}>{t('They never run out, and number twelve is the same for everybody. Keys: Z takes one back, R starts over, H is pity.')}</p>
        </Pane>
      </div>
    )
  }
  return (
    <div className={styles.over}>
      <Pane title={t('MENU')} className={`${styles.card} ${styles.narrow}`} onClose={() => desk.turnTo(null)}>
        <div className={styles.column}>
          <button type="button" className={styles.main} autoFocus onClick={() => desk.turnTo(null)}>
            {t('GO ON')}
          </button>
          <button type="button" onClick={() => desk.turnTo('help')}>
            {t('HOW IT WORKS')}
          </button>
          <button type="button" onClick={desk.mute}>
            {t(view.muted ? 'SOUND: OFF' : 'SOUND: ON')}
          </button>
          {!view.solved && (
            <button type="button" onClick={desk.leaveThem}>
              {t('LEAVE THEM, NEXT ONE')}
            </button>
          )}
          <button type="button" onClick={desk.toCover}>
            {t('COVER')}
          </button>
        </div>
      </Pane>
    </div>
  )
}
