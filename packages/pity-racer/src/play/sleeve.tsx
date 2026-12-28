import styles from './sleeve.module.css'
import { t } from '../german'

/**
 * The printed part of the box: what the Pity shelf's covers all have, in this
 * game's own hand. A spine, a title too big for the screen, a sticker making a
 * promise and the name again in katakana. Nothing here can be pressed; the
 * choosing is ./cover's, and it is laid out around these.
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
      <span className={styles.spineText}>{t('NEON · LOOPINGS · SOME PITY')}</span>
    </div>
  )
}

export function Title() {
  return (
    <h1 className={styles.title}>
      {['PITY', 'RACER'].map((word) => (
        <span key={word} className={styles.word} data-text={word}>
          <span className={styles.face}>{word}</span>
        </span>
      ))}
    </h1>
  )
}

/** "Pity Racer", and a stamp under it that reads "last place". */
export function Kana() {
  return (
    <div className={styles.kana} lang="ja" aria-hidden="true">
      <span>ピティ・レーサー</span>
      <span className={styles.stamp}>最下位</span>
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
        {t('LAST IS')}
        <br />
        {t('THE NEW')}
        <br />
        {t('FAST*')}
        <span className={styles.stickerFace}>(T_T)</span>
      </span>
    </div>
  )
}

export function Footnote() {
  return <span className={styles.footnote}>{t('*the further back, the better the boxes')}</span>
}
