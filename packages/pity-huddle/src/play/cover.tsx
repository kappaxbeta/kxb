import { t } from '../german'
import styles from './cover.module.css'
import type { Desk } from './desk'
import { record } from './lines'
import { Kana, Spine, Sticker, Title } from './sleeve'
import type { View } from './view'

/** The cover, over a room that is being solved by itself. One button, and which puzzle it is for. */
export function Cover({ view, desk }: { view: View; desk: Desk }) {
  const { no, far, way, alone, helped } = view.shelf
  return (
    <div className={`${styles.cover} font-pixel`} data-cover>
      <Spine />
      <div className={styles.body}>
        <header className={styles.head}>
          <span>KXB ARCADE</span>
          <span className={styles.who}>{t('1 PLAYER')}</span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />

        <section className={styles.which} aria-label={t('Which puzzle')}>
          <div className={styles.number}>
            <button type="button" aria-label={t('The one before')} disabled={no <= 1} onClick={() => desk.choose(-1)}>
              <Arrow back />
            </button>
            <h2>{t('PUZZLE {no}', { no })}</h2>
            <button type="button" aria-label={t('The one after')} disabled={no >= far} onClick={() => desk.choose(1)}>
              <Arrow />
            </button>
          </div>
          <p>{record(alone, helped)}</p>
        </section>

        <button type="button" className={styles.start} onClick={desk.enter}>
          {t(way.length > 0 ? 'GO ON' : 'GO IN')}
        </button>
      </div>
    </div>
  )
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M4 1.5L9 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
