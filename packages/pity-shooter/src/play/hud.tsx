'use client'

import type { Session } from '../net'
import { called, t } from '../german'
import { ARSENAL, BOOSTER_NAMES, FULL_PITY, LASTS } from '../rules'
import { THINGS } from '../scene'
import { Board, readBoard } from './board'
import { Crosshair } from './crosshair'
import styles from './hud.module.css'
import type { News } from './news'
import { Radar } from './radar'
import { clock, shotsOf, type View } from './view'

/**
 * Over the fight: how you are, what you are holding, who is winning.
 *
 * Bottom left is you, bottom right the gun, top left the table, top right
 * where everybody is and who just got whom. The middle belongs to the
 * crosshair and to one word at a time.
 */

export function Hud({
  view,
  news,
  session,
  loud,
  board,
  hosted,
  muted,
  onMute,
  onLeave,
}: {
  view: View
  news: News
  session: Session
  loud: Map<string, number>
  board: boolean
  /** Inside somebody's page rather than on its own, where the page has a Leave of its own. */
  hosted: boolean
  muted: boolean
  onMute: () => void
  onLeave: () => void
}) {
  const weak = view.health <= 35
  const killer = news.feed.findLast((line) => line.who === 'YOU')
  const top = view.rows.slice(0, 5)
  const you = view.rows.find((row) => row.own)
  const shown = you && !top.includes(you) ? [...top.slice(0, 4), you] : top
  return (
    <div className={`${styles.hud} ${hosted ? styles.hosted : ''} font-pixel`}>
      {view.alive && <Crosshair holding={view.holding} tick={news.tick} stings={news.stings} />}

      {news.word && (
        <p key={news.word.id} className={styles.word} style={{ color: news.word.tint }}>
          <b>{news.word.text}</b>
          {news.word.small && <span>{news.word.small}</span>}
        </p>
      )}
      {!view.alive && view.phase === 'play' && (
        <p className={styles.dead}>
          {killer?.by ? (
            <>
              <span style={{ color: killer.byTint }}>{called(killer.by)}</span> {t('got you')}
            </>
          ) : (
            t('that was you')
          )}{' '}
          {t('· back in {n}', { n: view.back })}
          {view.gift && <small>{t.any(view.gift)}</small>}
        </p>
      )}

      <ol className={styles.rows}>
        {shown.map((row) => (
          <li key={row.id} className={`${styles.row} ${row.own ? styles.mine : ''}`}>
            <b>{row.score}</b>
            <span style={{ color: row.tint }}>{row.name}</span>
          </li>
        ))}
      </ol>

      <div className={styles.top}>
        <p className={`${styles.time} ${view.left <= 30 ? styles.late : ''}`}>{clock(view.left)}</p>
        <p className={styles.target}>{t('FIRST TO {n}', { n: view.settings.target })}</p>
      </div>

      <div className={styles.side}>
        <div className={styles.tools}>
          <button type="button" className={styles.tool} aria-pressed={!muted} aria-label={muted ? t('Sound on') : t('Sound off')} onClick={onMute}>
            {muted ? t('MUTED') : '♪'}
          </button>
          <button type="button" className={styles.tool} onClick={onLeave}>
            {t('LEAVE')}
          </button>
        </div>
        <p className={styles.escape}>{muted ? t('ESC stop · M sound on') : t('ESC stop · M mute')}</p>
        <Radar session={session} loud={loud} />
        <ul className={styles.feed}>
          {news.feed.map((line) => (
            <li key={line.id}>
              {line.by && <span style={{ color: line.byTint }}>{called(line.by)}</span>}
              <em>{line.by ? `${t.any(ARSENAL[line.weapon].name).toLowerCase()}${line.head ? ' ◎' : ''}` : t('oh no,')}</em>
              <span style={{ color: line.whoTint }}>{called(line.who)}</span>
            </li>
          ))}
        </ul>
      </div>

      {view.alive && (
        <>
          <div className={styles.life}>
            <div className={styles.boosts}>
              {view.boosts.map(({ kind, left }) => (
                <span key={kind} className={styles.boost} style={{ color: THINGS[kind] }}>
                  {t.any(BOOSTER_NAMES[kind])}
                  <i style={{ transform: `scaleX(${Math.min(1, left / LASTS[kind])})` }} />
                </span>
              ))}
            </div>
            <p className={styles.number} style={{ color: weak ? '#ff5f7a' : '#ffffff' }}>
              {view.health}
              {view.shield > 0 && <small>+{view.shield}</small>}
              {view.pity > 1 && (
                <small style={{ color: THINGS.heart }} aria-label={t('Pity {n}', { n: view.pity })}>
                  {'♥'.repeat(Math.min(view.pity, FULL_PITY))}
                </small>
              )}
            </p>
            <div className={styles.bar} style={{ color: weak ? '#ff3355' : '#4df3ff' }}>
              <i style={{ transform: `scaleX(${view.health / 100})` }} />
            </div>
            <div className={`${styles.bar} ${styles.thin}`}>
              <i style={{ transform: `scaleX(${view.shield / 100})` }} />
            </div>
          </div>

          <div className={styles.gun}>
            <b>{shotsOf(view)}</b>
            <span style={{ color: THINGS[view.holding] }}>{t.any(ARSENAL[view.holding].name)}</span>
            {view.special && (
              <small>Q · {view.holding === 'blaster' ? `${t.any(ARSENAL[view.special].name)} ${view.ammo}` : t.any(ARSENAL.blaster.name)}</small>
            )}
          </div>
          {(you?.deaths ?? 0) === 0 && (you?.score ?? 0) === 0 && (
            <p className={styles.hint}>{t('WASD run · SPACE jump, twice · CLICK shoot · RIGHT CLICK look closer · Q other gun · TAB scores')}</p>
          )}
        </>
      )}

      {board && (
        <div className="absolute inset-0 grid place-items-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#07061a]/90 p-5">
            <Board rows={readBoard(session)} />
          </div>
        </div>
      )}
    </div>
  )
}
