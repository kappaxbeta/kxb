import { ITEMS, ITEM_NAMES } from '../race'
import { spoken } from '@kxb/tongue'
import { t } from '../german'
import { paintOf } from '../scene'
import type { Course } from '../track'
import styles from './hud.module.css'
import { ItemIcon } from './item-icon'
import { CourseMap } from './map'
import type { News } from './news'
import { clock, nth, type View } from './view'

/** Everything written on the windscreen while you drive. */
export function Hud({ view, news, course, glass, muted, onMute, onPause }: { view: View; news: News; course: Course; glass: boolean; muted: boolean; onMute: () => void; onPause: () => void }) {
  const { you, board, settings } = view
  return (
    <div className={`${styles.hud} font-pixel`} data-glass={glass || undefined}>
      <div className={styles.top}>
        {you && (
          <div className={styles.laps}>
            <span>
              {t('LAP')} <b>{you.lap}</b>/{settings.laps}
            </span>
            <span className={styles.time}>{clock(you.finished ?? view.time)}</span>
          </div>
        )}
        {you && <Slot view={view} />}
        <div className={styles.corner}>
          <button type="button" onClick={onMute} aria-label={muted ? t('Sound on') : t('Sound off')} aria-pressed={muted}>
            {muted ? t('MUTED') : t('SOUND')}
          </button>
          <button type="button" onClick={onPause} aria-label={t('Pause')}>
            II
          </button>
        </div>
      </div>

      <ol className={styles.board} aria-label={t('Order')}>
        {board.map((car, index) => (
          <li key={car.id} data-me={car.me || undefined}>
            <i>{index + 1}</i>
            <span className={styles.chip} style={{ background: paintOf(car.slot) }} />
            {car.name}
          </li>
        ))}
      </ol>

      <CourseMap course={course} cars={board} className={styles.map} />

      {news && (
        <p key={news.key} className={styles.news} style={{ color: news.colour }} role="status">
          {news.text}
          {news.small && <small>{news.small}</small>}
        </p>
      )}
      {view.phase === 'count' && !glass && (
        <p className={styles.keys}>
          <b>↑</b> {t('GAS')} <b>← →</b> {t('STEER')} <b>{t('SPACE')}</b> {t('HOLD TO DRIFT')} <b>E</b> {t('ITEM')} <b>C</b> {t('LOOK BACK')}
        </p>
      )}

      {you && you.finished === null && (
        <>
          <p className={styles.place} data-first={you.place === 1 || undefined} aria-label={t('Place {n} of {m}', { n: you.place, m: board.length })}>
            <b key={you.place}>{you.place}</b>
            {spoken() === 'de' ? nth(you.place) : <sup>{nth(you.place)}</sup>}
          </p>
          <div className={styles.dash}>
            <p className={styles.speed}>
              <b>{you.speed}</b> KM/H
            </p>
            <span className={styles.meter} data-hot={you.boost > 0 || undefined} data-spark={you.sliding ? (you.charge >= 1 ? 2 : you.charge > 0.45 ? 1 : 0) : undefined}>
              <i style={{ transform: `scaleX(${you.sliding ? you.charge : you.boost || Math.min(1, you.speed / 420)})` }} />
            </span>
          </div>
        </>
      )}
    </div>
  )
}

function Slot({ view }: { view: View }) {
  const you = view.you!
  const item = you.item
  return (
    <div className={styles.slot} data-full={item ? true : undefined} style={item ? { borderColor: ITEMS[item].colour } : undefined} role="status" aria-label={item ? t.any(ITEMS[item].label) : t('No item')}>
      {you.rolling ? (
        <span className={styles.reel} aria-hidden="true">
          {[...ITEM_NAMES, ITEM_NAMES[0]].map((name, index) => (
            <ItemIcon key={index} item={name} />
          ))}
        </span>
      ) : (
        item && <ItemIcon item={item} />
      )}
      {item && item === 'triple' && <em>×{you.uses}</em>}
    </div>
  )
}
