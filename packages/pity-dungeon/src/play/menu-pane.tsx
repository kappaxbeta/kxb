import { useState } from 'react'
import { BEASTS, HABIT_FACTS, HABITS, type BeastKind } from '../rules'
import styles from './cards.module.css'
import type { Desk } from './desk'
import { GhostFace } from './ghost-face'
import { Pane } from './pane'
import type { View } from './view'
import { t } from '../german'

/** The menu, and the page of who is who. */
export function MenuPane({ view, desk }: { view: View; desk: Desk }) {
  const [sure, setSure] = useState(false)
  if (view.panel === 'help') {
    return (
      <div className={styles.over}>
        <Pane title={t('HOW.TXT')} label={t('How it works')} className={`${styles.card} ${styles.long}`} onClose={() => desk.turnTo(null)}>
          <p>{t('You go, then your ghosts, then everybody else. Red tiles hurt whoever is on them when it is their turn, and that can be one of them.')}</p>
          <h3>{t('Who is down here')}</h3>
          <dl className={styles.list}>
            {(Object.keys(BEASTS) as BeastKind[]).map((kind) => (
              <div key={kind}>
                <dt>{t.any(BEASTS[kind].name)}</dt>
                <dd>{t.any(BEASTS[kind].does)}</dd>
              </div>
            ))}
          </dl>
          <h3>{t('What gets you decides your ghost')}</h3>
          <dl className={styles.list}>
            {HABITS.map((habit) => (
              <div key={habit}>
                <dt>
                  <GhostFace habit={habit} className={styles.tiny} /> {t.any(HABIT_FACTS[habit].name)}
                </dt>
                <dd>{t.any(HABIT_FACTS[habit].does)}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.small}>{t('There is room for nine. The deeper one of them got, the less rest it needs.')}</p>
        </Pane>
      </div>
    )
  }
  return (
    <div className={styles.over}>
      <Pane title={t('MENU.EXE')} label={t('Menu')} className={`${styles.card} ${styles.narrow}`} onClose={() => desk.turnTo(null)}>
        <div className={styles.column}>
          <button type="button" className={styles.main} onClick={() => desk.turnTo(null)}>
            {t('GO ON')}
          </button>
          <button type="button" onClick={() => desk.turnTo('help')}>
            {t('WHO IS WHO')}
          </button>
          <button type="button" aria-pressed={!view.muted} onClick={desk.mute}>
            {view.muted ? t('SOUND OFF') : t('SOUND ON')}
          </button>
          {view.run.stage.at === 'play' && (
            <button type="button" onClick={() => (sure ? desk.giveUp() : setSure(true))}>
              {sure ? t('SURE? IT LEAVES A SLEEPER') : t('LIE DOWN')}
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
