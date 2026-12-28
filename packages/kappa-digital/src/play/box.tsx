import type { ReactNode } from 'react'
import { t } from '../german'
import styles from './box.module.css'

/**
 * The box the game comes in, laid over a village that is already running: the
 * Arcade's spine down the left and its name across the top, a title that does
 * not fit, a sticker with a promise on it, and in small letters what is wrong
 * with the promise.
 */
const BURST = Array.from({ length: 48 }, (_, index) => {
  const angle = (index / 48) * Math.PI * 2
  const reach = index % 2 === 0 ? 49 : 41.5
  return `${(50 + Math.cos(angle) * reach).toFixed(2)},${(50 + Math.sin(angle) * reach).toFixed(2)}`
}).join(' ')

/** `children` is what stands at the foot of the box: who to be, and the way in. */
export function Box({ children }: { children: ReactNode }) {
  return (
    <div className={`${styles.box} font-pixel`} data-cover>
      <div className={styles.spine} aria-hidden="true">
        <span>{t('VAPORWAVE · VILLAGE · TECHNO')}</span>
      </div>
      <div className={styles.front}>
        <div className={styles.header}>KXB ARCADE</div>
        <h1 className={styles.title} aria-label="Kappa Digital">
          {['KAPPA', 'DIGITAL'].map((word) => (
            <span key={word} aria-hidden="true" data-text={word}>
              {word}
            </span>
          ))}
        </h1>
        <div className={styles.foot}>{children}</div>
        <p className={styles.kana} lang="ja" aria-hidden="true">
          カッパ・デジタル
        </p>
        <p className={styles.sticker}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <polygon points={BURST} fill="#fffb96" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span>
            {t('BUY A')}
            <br />
            {t('HOUSE WITH')}
            <br />
            {t('FRUIT*')}
            <small>{t('the bank is a vending machine')}</small>
          </span>
        </p>
        <p className={styles.footnote}>{t('*it is a tent. it has potential.')}</p>
      </div>
    </div>
  )
}
