'use client'

import { useState } from 'react'
import { t } from '../german'
import { LAPS, MOST_CARS, PACE, PACES, type Settings } from '../race'
import { readName, type Course } from '../track'
import styles from './cover.module.css'
import { CourseMap } from './map'
import type { Records } from './records'
import { Footnote, Kana, Spine, Sticker, Title } from './sleeve'
import { clock, comma, type View } from './view'

/**
 * The cover, over a race that is already going round without you.
 *
 * It is the lobby as well: alone it is where you set the race up, and in a room
 * it also says who is here and who is choosing. Nobody has to be ready. START
 * puts everybody in the room on one grid, and bots make up the numbers. What is
 * printed on the box rather than pressed is in ./sleeve.
 */

const after = <T,>(list: readonly T[], now: T): T => list[(list.indexOf(now) + 1) % list.length]

export function Cover({
  view,
  course,
  records,
  online,
  invite,
  onTogether,
  notice,
  onSettings,
  onPlay,
  onReroll,
}: {
  view: View
  course: Course
  records: Records | null
  online: boolean
  invite: string | null
  onTogether?: () => void
  notice: string | null
  onSettings: (change: Partial<Settings>) => void
  onPlay: () => void
  onReroll: () => void
}) {
  const { settings } = view
  const running = online && (view.phase === 'race' || view.phase === 'count')
  const choosing = view.owner && !running
  const people = view.others.length + 1
  const best = records?.laps[course.code]
  const mood = { '--left': course.mood.left, '--right': course.mood.right, '--sun': course.mood.sunTop, '--low': course.mood.sunLow } as React.CSSProperties
  return (
    <div className={`${styles.cover} font-pixel`} style={mood} data-cover>
      <Spine />
      <div className={styles.body}>
        <header className={styles.head}>
          <span>KXB ARCADE</span>
          <span>{t('BEST {time}', { time: best === undefined ? '-:--' : clock(best) })}</span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />

        <section className={styles.course} aria-label={t('Course')}>
          <CourseMap course={course} className={styles.map} />
          <div>
            <h2>{readName(course.name)}</h2>
            <p>
              {comma((course.road.length / 1000).toFixed(1))} KM · {t(course.loops === 1 ? '{n} LOOPING' : '{n} LOOPINGS', { n: course.loops })}
              {course.twists > 0 && ` · ${t(course.twists === 1 ? '{n} CORKSCREW' : '{n} CORKSCREWS', { n: course.twists })}`}
            </p>
            <p className={styles.code}>
              {t('CODE {code}', { code: course.code })}
            </p>
          </div>
          {choosing && (
            <button type="button" className={styles.small} onClick={onReroll}>
              {t('NEW COURSE')}
            </button>
          )}
        </section>

        <footer className={styles.foot}>
          {online && (
            <p className={styles.say} role="status">
              {!view.settled
                ? t('Finding the room…')
                : running
                  ? t('A race is on. You are on the next grid.')
                  : view.others.length > 0
                    ? t(view.owner ? 'Here with {names}' : 'Here with {names} · they choose the course, anybody can start', { names: view.others.join(', ') })
                    : t('Just you so far. Send somebody the link.')}
            </p>
          )}
          {notice && <p className={styles.say}>{notice}</p>}
          <div className={styles.row}>
            <button type="button" autoFocus className={styles.start} data-pad-first onClick={onPlay} disabled={!view.settled || !view.canStart}>
              {view.asking ? t('ASKING…') : t('START')}
            </button>
            <div className={styles.stepper} role="group" aria-label={t('Cars on the grid')}>
              <button type="button" aria-label={t('One car fewer')} disabled={!choosing || settings.cars <= Math.max(1, people)} onClick={() => onSettings({ cars: settings.cars - 1 })}>
                −
              </button>
              <output aria-live="polite">
                <b>{Math.max(settings.cars, people)}</b> {Math.max(settings.cars, people) === 1 ? t('CAR') : t('CARS')}
              </output>
              <button type="button" aria-label={t('One car more')} disabled={!choosing || settings.cars >= MOST_CARS} onClick={() => onSettings({ cars: settings.cars + 1 })}>
                +
              </button>
            </div>
            <button type="button" className={styles.choice} disabled={!choosing} title={t('How many laps')} onClick={() => onSettings({ laps: after<number>(LAPS, settings.laps) })}>
              {t(settings.laps === 1 ? '{n} LAP' : '{n} LAPS', { n: settings.laps })}
            </button>
            <button type="button" className={styles.choice} disabled={!choosing} title={t('How fast everybody is')} onClick={() => onSettings({ pace: after(PACES, settings.pace) })}>
              {t.any(PACE[settings.pace].label)}
            </button>
            {invite && <Invite link={invite} />}
            {onTogether && (
              <button type="button" className={styles.choice} title={t('Open a room and send the link to somebody')} onClick={onTogether}>
                {t('WITH FRIENDS')}
              </button>
            )}
            <Footnote />
          </div>
          {records && records.races > 0 && (
            <p className={styles.say}>
              {t('{n} WON OF {m}', { n: records.wins, m: records.races })}
            </p>
          )}
        </footer>
      </div>
    </div>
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
    <button type="button" className={styles.choice} onClick={copy}>
      {copied ? t('LINK COPIED') : t('COPY INVITE')}
    </button>
  )
}
