import { t } from '../german'
import styles from './sleeve.module.css'

/**
 * The printed part of the box, in the hand all the Pity games are printed in: a
 * spine, a title too big for the screen, the name in katakana and a sticker
 * with a promise on it. Nothing here can be pressed; ./cover does the choosing.
 */

/** Twenty-four points round a circle, alternately long and short: a sticker's starburst. */
const BURST = Array.from({ length: 48 }, (_, index) => {
  const angle = (index / 48) * Math.PI * 2
  const reach = index % 2 === 0 ? 49 : 41
  return `${(50 + Math.cos(angle) * reach).toFixed(2)},${(50 + Math.sin(angle) * reach).toFixed(2)}`
}).join(' ')

export function Spine() {
  return (
    <div className={styles.spine} aria-hidden="true">
      <span className={styles.spineText}>{t('NEON · TWO SIDES · SOME PITY')}</span>
    </div>
  )
}

export function Title() {
  return (
    <h1 className={styles.title} aria-label="Pity Tower">
      {['PITY', 'TOWER'].map((word) => (
        <span key={word} className={styles.word} data-text={word} aria-hidden="true">
          <span className={styles.face}>{word}</span>
        </span>
      ))}
    </h1>
  )
}

/** "Pity Tower", and a stamp under it that reads "on night shift". */
export function Kana() {
  return (
    <div className={styles.kana} lang="ja" aria-hidden="true">
      <span>ピティ・タワー</span>
      <span className={styles.stamp}>夜勤中</span>
    </div>
  )
}

export function Sticker() {
  return (
    <div className={styles.sticker} aria-hidden="true">
      <svg className={styles.burst} viewBox="0 0 100 100">
        <polygon points={BURST} fill="#ffd23d" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <span className={styles.stickerText}>
        {t('LOSE A')}
        <br />
        {t('LIGHT, GET')}
        <br />
        {t('FLOWERS*')}
        <span className={styles.stickerFace}>(T_T)</span>
      </span>
    </div>
  )
}

export function Footnote() {
  return <span className={styles.footnote}>{t('*and 14 coins, and a card')}</span>
}
