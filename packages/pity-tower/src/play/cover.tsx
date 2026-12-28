import { useState } from 'react'
import { t } from '../german'
import { codeOf, freshSeed, LEVELS, type Level, type Side } from '../sim'
import styles from './cover.module.css'
import type { Desk, Desktop } from './desk'
import { LandMap } from './land-map'
import { Footnote, Kana, Spine, Sticker, Title } from './sleeve'

/**
 * The cover, over a night the computer is playing against itself.
 *
 * The one thing to decide is which side of the tower to be on, so that is the
 * thing with two buttons; how well the computer plays is the small one.
 */
const SIDES: { side: Side; name: string; does: string }[] = [
  { side: 0, name: 'I BUILD', does: 'Keep the lights on until sunrise' },
  { side: 1, name: 'I SEND', does: 'Send the crowd that puts them out' },
]
const NAMES: Record<Level, string> = { mild: 'MILD', fair: 'FAIR', grim: 'GRIM' }

export type Around = { invite?: string | null; onTogether?: () => void; notice?: string | null }

export function Cover({ desk, desktop, invite, onTogether, notice }: { desk: Desk; desktop: Desktop } & Around) {
  const { settings, line, company, starting } = desktop
  const { seed, level, side } = settings
  const friend = company[0]
  const say =
    line === 'opening' ? t('Looking for the room') : line === 'lost' ? t('Could not reach the room, so this is you and the computer.') : friend ? t('{name} is here and gets the other side', { name: friend }) : line === 'open' ? t('Nobody else is here yet. The computer plays until they are') : notice
  return (
    <div className={`${styles.cover} font-pixel`} data-cover>
      <Spine />
      <div className={styles.body}>
        <header className={styles.head}>
          <span>KXB ARCADE</span>
          <span className={styles.who}>{t('12:00 - 6:00 AM')}</span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />

        <section className={styles.course} aria-label={t('Land')}>
          <LandMap seed={seed} className={styles.map} />
          <div>
            <h2>{codeOf(seed)}</h2>
            <p>{t.any(SIDES[side].does)}</p>
          </div>
          <button type="button" className={styles.small} onClick={() => desk.settle({ seed: freshSeed() })}>
            {t('NEW ROAD')}
          </button>
        </section>

        <footer className={styles.foot}>
          <div className={styles.row}>
            <button
              type="button"
              className={styles.start}
              data-pad-first
              disabled={starting || line === 'opening'}
              onClick={() => {
                desk.sound.wake()
                desk.start()
              }}
            >
              {starting ? t('WAIT') : t('START')}
            </button>
            <div className={styles.sides} role="group" aria-label={t('Your side')}>
              {SIDES.map((one) => (
                <button key={one.side} type="button" aria-pressed={one.side === side} title={t.any(one.does)} onClick={() => desk.settle({ side: one.side })}>
                  {t.any(one.name)}
                </button>
              ))}
            </div>
            <button type="button" className={styles.choice} title={t('How well the computer plays')} onClick={() => desk.settle({ level: LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length] })}>
              {t.any(NAMES[level])}
            </button>
            {onTogether && (
              <button type="button" className={styles.choice} onClick={onTogether}>
                {t('WITH A FRIEND')}
              </button>
            )}
            {invite && <CopyLink link={invite} />}
            <Footnote />
          </div>
          {say && (
            <p className={styles.say} role="status">
              {say}
            </p>
          )}
        </footer>
      </div>
    </div>
  )
}

function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // No clipboard here: the address bar has the same link in it.
      setCopied(false)
    }
  }
  return (
    <button type="button" className={styles.choice} onClick={() => void copy()}>
      {copied ? t('COPIED') : t('COPY LINK')}
    </button>
  )
}
