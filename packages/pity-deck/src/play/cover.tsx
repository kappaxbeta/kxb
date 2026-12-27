import { INK } from '../art/ink'
import { faceOf } from '../cards'
import { RIVALS } from '../rivals'
import { Card } from './card'
import styles from './cover.module.css'
import type { Desk } from './desk'
import type { View } from './view'

/**
 * The cover, as the Pity shelf's box: a spine down the left, a rule across the
 * top, a title too big for the screen, a starburst making a promise and a
 * footnote explaining it. What is on this one is the prize: a fan of the cards
 * you only get by losing.
 */
const FAN = ['group-hug', 'charity-match', 'broken-heart', 'deus-ex', 'participation-trophy'] as const

/** Twenty-two points round a circle, alternately long and short: a sticker's starburst. */
const BURST = Array.from({ length: 44 }, (_, i) => {
  const angle = (i / 44) * Math.PI * 2
  const reach = i % 2 ? 42 : 50
  return `${(50 + Math.cos(angle) * reach).toFixed(2)},${(50 + Math.sin(angle) * reach).toFixed(2)}`
}).join(' ')

export function Cover({ view, desk }: { view: View; desk: Desk }) {
  const { saved, shelf } = view
  return (
    <div className={`${styles.cover} font-pixel`} data-cover>
      <div className={styles.spine}>
        <span>NEO VAPORWAVE · CARDS</span>
      </div>
      <div className={styles.body}>
        <header className={styles.header}>
          <span>KXB ARCADE</span>
          <span>BEST {String(shelf.best).padStart(5, '0')}</span>
        </header>
        <div className={styles.rule} />

        <div className={styles.fan} aria-hidden="true">
          {FAN.map((id, i) => (
            <span key={id} style={{ '--i': i - 2 } as React.CSSProperties}>
              <Card face={faceOf(id)} />
            </span>
          ))}
        </div>

        <h1 className={styles.title}>
          <span data-text="PITY">
            <b>PITY</b>
          </span>
          <span data-text="DECK">
            <b>DECK</b>
          </span>
        </h1>
        <span className={styles.kana} lang="ja" aria-hidden="true">
          ピティ・デッキ
        </span>

        <div className={styles.sticker} aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <polygon points={BURST} fill={INK.butter} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span>
            LOSERS
            <br />
            DRAW
            <br />
            BETTER*
          </span>
        </div>

        <footer className={styles.foot}>
          <div className={styles.buttons}>
            {saved ? (
              <>
                <button type="button" autoFocus className={styles.play} onClick={desk.resume}>
                  CONTINUE
                </button>
                <button type="button" className={styles.chip} onClick={desk.newRun}>
                  NEW RUN
                </button>
                <span className={styles.note}>
                  You are at rival {saved.rung + 1} of {RIVALS.length}
                </span>
              </>
            ) : (
              <>
                <button type="button" autoFocus className={styles.play} onClick={desk.newRun}>
                  PLAY
                </button>
                {shelf.keepsakes.length > 0 ? (
                  <span className={styles.note}>Kept for you: {shelf.keepsakes.map((id) => faceOf(id).name).join(', ')}</span>
                ) : (
                  <>
                    <span className={styles.chip}>TOUCH</span>
                    <span className={styles.chip}>MOUSE</span>
                    <span className={styles.chip}>1 PLAYER</span>
                  </>
                )}
              </>
            )}
          </div>
          <span className={styles.footnote}>*lose a fight and they give you a card out of pity</span>
        </footer>
      </div>
    </div>
  )
}
