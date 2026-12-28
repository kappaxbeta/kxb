'use client'

import { useState } from 'react'
import { t } from '../german'
import { SKILLS, SKILL_NAMES } from '../bots'
import { accuracy, SEATS, TARGETS, type Career, type Settings } from '../rules'
import { MOODS, readName } from '../world'
import styles from './cover.module.css'
import { comma, type View } from './view'

/**
 * The cover, laid over an island that is already being fought on.
 *
 * It is the lobby as well. Alone it is where you set the match up; in a room
 * it also says who else is here and who is choosing. There is no ready button
 * and nobody to wait for: PLAY starts the match, or walks into the one that is
 * on, and the bots make up the numbers either way.
 */

function burst(points = 24): string {
  return Array.from({ length: points * 2 }, (_, index) => {
    const angle = (index / (points * 2)) * Math.PI * 2
    const reach = index % 2 === 0 ? 50 : 42
    return `${(50 + Math.cos(angle) * reach).toFixed(2)},${(50 + Math.sin(angle) * reach).toFixed(2)}`
  }).join(' ')
}
const BURST = burst()

const COLOURS = {
  '--pink': '#ff3fa4',
  '--cyan': '#4df3ff',
  '--violet': '#7a4dff',
  '--glow': '#5bffc8',
  '--sun': '#ffd84a',
  '--zenith': '#03020c',
  '--deep': '#100a33',
  '--ice': '#dcfdff',
} as React.CSSProperties

const after = <T,>(list: readonly T[], now: T): T => list[(list.indexOf(now) + 1) % list.length]

export function Cover({
  view,
  career,
  online,
  invite,
  onTogether,
  notice,
  onSettings,
  onPlay,
  onReroll,
}: {
  view: View
  career: Career | null
  online: boolean
  /** A link that brings somebody here, when there is a room to bring them to. */
  invite: string | null
  onTogether?: () => void
  notice: string | null
  onSettings: (change: Partial<Settings>) => void
  onPlay: () => void
  onReroll: () => void
}) {
  const { settings } = view
  const running = view.phase === 'play'
  const choosing = view.owner && !running
  return (
    <div className={`${styles.art} font-pixel`} style={COLOURS} data-cover>
      <div className={styles.spine}>
        <span className={styles.spineText}>{t('NEON · {n} SKIES · NO MERCY, SOME PITY', { n: MOODS.length })}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.header}>
          <span>KXB ARCADE</span>
          <span className={styles.course}>
            {t('ISLAND {code}', { code: view.code })}
            {choosing && (
              <button type="button" className={styles.reroll} onClick={onReroll} aria-label={t('Grow another island')}>
                ↻
              </button>
            )}
          </span>
        </div>
        <div className={styles.rule} />

        <h1 className={styles.title}>
          <span className={styles.word} data-text="PITY">
            <span className={styles.face}>PITY</span>
          </span>
          <span className={`${styles.word} ${styles.indent}`} data-text="SHOOTER">
            <span className={styles.face}>SHOOTER</span>
          </span>
        </h1>
        <p className={styles.place}>{readName(view.island)}</p>

        <div className={styles.sticker} aria-hidden="true">
          <svg className={styles.burst} viewBox="0 0 100 100">
            <polygon points={BURST} fill="#ff3fa4" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span className={styles.stickerText}>
            {t('LOSE')}
            <br />
            {t('BETTER*')}
            <span className={styles.stickerSmall}>
              {t('*free guns')}
              <br />
              {t('for the hopeless')}
            </span>
          </span>
        </div>

        <div className={styles.foot}>
          <div>
            {online && (
              <p className={styles.room} role="status">
                {!view.settled
                  ? t('Finding the room…')
                  : view.others.length > 0
                    ? t(view.owner || running ? 'Here with {names}' : 'Here with {names} · they are choosing the match', { names: view.others.join(', ') })
                    : t('Just you so far. Send somebody the link.')}
              </p>
            )}
            {notice && <p className={styles.room}>{notice}</p>}
            <div className={styles.chips}>
              <button type="button" autoFocus className={styles.play} data-pad-first onClick={onPlay}>
                {running ? t('JOIN IN') : t('PLAY')}
              </button>
              <Chip label={t('Seats on the island')} on={choosing} onClick={() => onSettings({ seats: after(SEATS, settings.seats as 2) })}>
                {t(online ? '{n} SEATS' : '{n} FIGHTERS', { n: settings.seats })}
              </Chip>
              <Chip label={t('How good the bots are')} on={choosing} onClick={() => onSettings({ skill: after(SKILL_NAMES, settings.skill) })}>
                {t.any(`${SKILLS[settings.skill].label} BOTS`)}
              </Chip>
              <Chip label={t('Kills to win')} on={choosing} onClick={() => onSettings({ target: after(TARGETS, settings.target as 10) })}>
                {t('FIRST TO {n}', { n: settings.target })}
              </Chip>
              {invite && <Invite link={invite} />}
              {onTogether && (
                <Chip label={t('Open a room and send the link to somebody')} on onClick={onTogether}>
                  {t('WITH FRIENDS')}
                </Chip>
              )}
            </div>
          </div>
          {career && career.matches > 0 && (
            <p className={styles.career}>
              <span>
                {t('WON')} <b>{career.wins}</b> {t('OF')} <b>{career.matches}</b>
              </span>
              <span>
                {t('KILLS')} <b>{career.kills}</b>
              </span>
              <span>
                {t('PER DEATH')} <b>{comma((career.kills / Math.max(1, career.deaths)).toFixed(2))}</b>
              </span>
              <span>
                {t('AIM')} <b>{Math.round(accuracy(career) * 100)}%</b>
              </span>
              <span>
                {t('BEST RUN')} <b>{career.bestStreak}</b>
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function Chip({ label, on, onClick, children }: { label: string; on: boolean; onClick: () => void; children: React.ReactNode }) {
  if (!on) return <span className={styles.chip}>{children}</span>
  return (
    <button type="button" className={`${styles.chip} ${styles.chipButton}`} title={label} onClick={onClick}>
      {children}
    </button>
  )
}

function Invite({ link }: { link: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // No clipboard here: show the link itself, which can at least be selected.
      window.prompt(t('Send this to somebody'), link)
    }
  }
  return (
    <button type="button" className={`${styles.chip} ${styles.chipButton}`} onClick={copy}>
      {copied ? t('LINK COPIED') : t('COPY INVITE')}
    </button>
  )
}
