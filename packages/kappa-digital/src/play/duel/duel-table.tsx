import { faceOf } from '@kxb/pity-deck/cards'
import { incoming, nextTurn, type Run } from '@kxb/pity-deck/rules'
import { Card, Defs, Hand, said, WORDS } from '@kxb/pity-deck/table'
import { t } from '../../german'
import type { Desk } from '../desk'
import type { Bout, Seat } from './bout'
import { DuelResult } from './duel-result'
import styles from './duel-table.module.css'

/** A card fight, over the picture of it. The two of them stand in the middle, so everything else keeps to the edges. */
export function DuelTable({ desk, bout }: { desk: Desk; bout: Bout }) {
  const { run, busy, theirs, says, tells, pops, cast, result, name } = bout
  const { you, draw } = run.fight
  const { duels } = desk
  return (
    <div className={styles.table}>
      <Defs />
      <div className={styles.plates}>
        <Plate run={run} who="you" name={t('YOU')} />
        <div className={styles.them}>
          <Plate run={run} who="them" name={name.toUpperCase()} />
          {bout.who !== null && run.stage.at === 'fight' && <Next run={run} />}
          {says && !result && (
            <p key={says} className={styles.says}>
              {says}
            </p>
          )}
        </div>
      </div>

      {(['you', 'them'] as const).map((who) => (
        <div key={who} className={styles.pops} data-who={who} aria-hidden="true">
          {pops.filter((one) => one.who === who).map((one) => (
            <span key={one.id} data-tone={one.tone} style={{ '--lean': `${((one.id * 37) % 50) - 25}px` } as React.CSSProperties}>
              {one.text}
            </span>
          ))}
        </div>
      ))}
      {cast && !result && (
        <div key={cast.id} className={styles.cast} data-who={cast.who} data-kind={faceOf(cast.card).kind} aria-hidden="true">
          <Card face={faceOf(cast.card)} />
        </div>
      )}
      <p className={styles.tells} role="status">
        {tells && !result && <span key={tells.id}>{tells.text}</span>}
      </p>

      {result ? (
        <DuelResult desk={desk} bout={bout} result={result} />
      ) : (
        <div className={styles.bottom}>
          <div className={styles.keys}>
            <span className={styles.nerve} role="img" aria-label={t('{n} nerve left', { n: you.nerve })}>
              {Array.from({ length: Math.max(3, you.nerve) }, (_, index) => (
                <i key={index} data-on={index < you.nerve || undefined} />
              ))}
              <b>{t('NERVE')}</b>
            </span>
            <button type="button" className={styles.small} onClick={() => duels.giveUp()}>
              {t('LIE DOWN')}
            </button>
            <button type="button" className={styles.end} disabled={busy} onClick={duels.end}>
              {theirs ? t('THEIR TURN') : t('END TURN')} <kbd>E</kbd>
            </button>
          </div>
          <div className={styles.hand} data-wait={busy || undefined}>
            <Hand view={{ run, busy }} desk={duels} />
          </div>
          <span className={styles.pile}>{t('{n} to draw', { n: draw.length })}</span>
        </div>
      )}
    </div>
  )
}

const MARKS = { guard: '◆', guilt: '♥', static: '⚡', hype: '▲' } as const
function Plate({ run, who, name }: { run: Run; who: Seat; name: string }) {
  const side = run.fight[who]
  const marks: Partial<Record<keyof typeof MARKS, number>> = who === 'them' ? run.fight.them : run.fight.you
  const left = Math.max(0, side.hp / side.max)
  return (
    <div className={styles.plate} data-who={who}>
      <span className={styles.name}>
        {name} <b>{side.hp}</b>
      </span>
      <span className={styles.bar} role="img" aria-label={t('{n} of {all} health', { n: side.hp, all: side.max })}>
        {/* The pale one follows slowly, which is how much that hurt. */}
        <i style={{ transform: `scaleX(${left})` }} />
        <i style={{ transform: `scaleX(${left})` }} data-low={left < 0.35 || undefined} />
      </span>
      <span className={styles.marks}>
        {(Object.keys(MARKS) as (keyof typeof MARKS)[]).map((mark) =>
          marks[mark] ? (
            <span key={`${mark}${marks[mark]}`} data-mark={mark} title={WORDS.find(({ word }) => word.toLowerCase() === mark)?.means}>
              {MARKS[mark]} {t(`{n} ${mark}`, { n: marks[mark] })}
            </span>
          ) : null,
        )}
      </span>
    </div>
  )
}

/** What a neighbour is going to do, because they are much too polite not to say. */
function Next({ run }: { run: Run }) {
  const turn = nextTurn(run)
  const deadly = incoming(run) - run.fight.you.guard >= run.fight.you.hp
  return (
    <p className={styles.next} data-deadly={deadly || undefined}>
      <b>{t('NEXT: {turn}', { turn: turn.name })}</b>
      {turn.moves.map((move, index) => (
        <span key={index}>{said(run, move)}</span>
      ))}
    </p>
  )
}
