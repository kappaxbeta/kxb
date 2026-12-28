import { useMemo, useState } from 'react'
import { begin, freshSeed, leastLords, mostLords, type Level, type Mode } from '../sim'
import { t, type Words } from '../german'
import styles from './cover.module.css'
import type { Desk, Desktop } from './desk'
import { GalaxyMap } from './galaxy-map'
import { SavesPanel } from './saves-panel'
import { Footnote, Kana, Spine, Sticker, Title } from './sleeve'

/**
 * The cover, over a city the computer is building on fast forward.
 *
 * Everything a war starts from is one row: how many of you, against each other
 * or not, how many computers, how hard, or a war from the shelf instead.
 */
const MODES: { mode: Mode; name: Words; does: Words }[] = [
  { mode: 'solo', name: '1 PLAYER', does: 'You against the computer' },
  { mode: 'together', name: '2 TOGETHER', does: 'Two of you run one empire' },
  { mode: 'against', name: '2 AGAINST', does: 'Two of you, two empires' },
]
const LEVELS: Record<Level, Words> = { mild: 'MILD', fair: 'FAIR', grim: 'GRIM' }
const after = <T,>(list: readonly T[], now: T): T => list[(list.indexOf(now) + 1) % list.length]

export function Cover({ desktop, desk }: { desktop: Desktop; desk: Desk }) {
  const { ui } = desktop.view
  const { seed, mode, level, lords } = ui.settings
  const [shelf, setShelf] = useState(false)
  const game = useMemo(() => begin({ seed, mode, level, lords }), [seed, mode, level, lords])
  const chosen = MODES.find((one) => one.mode === mode)!
  const settle = (next: Mode) => desk.settle({ mode: next, lords: Math.max(leastLords(next), Math.min(mostLords(next), lords)) })
  const trouble = desktop.toasts[desktop.toasts.length - 1]
  return (
    <div className={`${styles.cover} font-pixel`} data-cover>
      <Spine />
      <div className={styles.body}>
        <header className={styles.head}>
          <span>KXB ARCADE</span>
          <span className={styles.who}>{desktop.person ? desktop.person.name.toUpperCase().slice(0, 18) : t('NOT SIGNED IN')}</span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />

        {shelf ? (
          <section className={styles.shelf} aria-label={t('Saved wars')}>
            <div className={styles.shelfHead}>
              <h2>{t('SAVED WARS')}</h2>
              <button type="button" className={styles.small} onClick={() => setShelf(false)}>
                {t('BACK')}
              </button>
            </div>
            <div className={styles.shelfBody}>
              <SavesPanel desk={desk} desktop={desktop} />
            </div>
          </section>
        ) : (
          <section className={styles.course} aria-label={t('Galaxy')}>
            <GalaxyMap game={game} className={styles.map} />
            <div>
              <h2>{game.planets[0].name}</h2>
              <p>
                {t('{planets} PLANETS · {rocks} ASTEROIDS', { planets: game.planets.length, rocks: game.rocks.length })}
              </p>
              <p className={styles.code}>{game.empires.filter((one) => !one.person).map((one) => one.name.toUpperCase()).join(' · ') || t('NO LORDS, JUST THE TWO OF YOU')}</p>
            </div>
            <button type="button" className={styles.small} onClick={() => desk.settle({ seed: freshSeed() })}>
              {t('NEW GALAXY')}
            </button>
          </section>
        )}

        <footer className={styles.foot}>
          {trouble && (
            <p className={styles.say} role="alert">
              {trouble.text}
            </p>
          )}
          {!shelf && (
            <div className={styles.row}>
              <button type="button" className={styles.start} data-pad-first disabled={ui.busy !== null} onClick={() => void desk.start()}>
                {ui.busy ?? t('START')}
              </button>
              <button type="button" className={styles.choice} title={t(chosen.does)} onClick={() => settle(after(MODES.map((one) => one.mode), mode))}>
                {t(chosen.name)}
              </button>
              <div className={styles.stepper} role="group" aria-label={t('Computer lords')}>
                <button type="button" aria-label={t('One lord fewer')} disabled={lords <= leastLords(mode)} onClick={() => desk.settle({ lords: lords - 1 })}>
                  −
                </button>
                <output aria-live="polite">
                  <b>{lords}</b> {lords === 1 ? t('LORD') : t('LORDS')}
                </output>
                <button type="button" aria-label={t('One lord more')} disabled={lords >= mostLords(mode)} onClick={() => desk.settle({ lords: lords + 1 })}>
                  +
                </button>
              </div>
              <button type="button" className={styles.choice} title={t('How hard the computer plays')} onClick={() => desk.settle({ level: after(['mild', 'fair', 'grim'] as const, level) })}>
                {t(LEVELS[level])}
              </button>
              <button type="button" className={styles.choice} onClick={() => setShelf(true)}>
                {t('LOAD')}
              </button>
              <Footnote />
            </div>
          )}
        </footer>
      </div>
    </div>
  )
}
