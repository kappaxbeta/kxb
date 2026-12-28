import { t } from '../german'
import { GUEST_KINDS, GUESTS, TOWER_KINDS, TOWERS } from '../sim'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'
import { Pane } from './pane'
import type { View } from './view'

/** The menu, and who everybody is. */
export function MenuPane({ desk, desktop, view }: { desk: Desk; desktop: Desktop; view: View }) {
  const close = () => desk.openWindow(null)
  const [name, other] = view.names.map((one, side) => (view.computers[side] ? t.any(one) : one))
  const company = view.computers.every((one) => !one)
  if (desktop.window === 'help') {
    return (
      <Pane title={t('WHO IS WHO')} onClose={close} className={styles.sheet}>
        <div className={styles.list}>
          <p>{view.side === 1 ? t('Put out every light in the tower before sunrise.') : t('Keep one light on until sunrise.')}</p>
          <dl className={styles.kinds}>
            {TOWER_KINDS.map((kind) => (
              <Line key={kind} name={TOWERS[kind].name} does={TOWERS[kind].does} />
            ))}
          </dl>
          <dl className={styles.kinds}>
            {GUEST_KINDS.map((kind) => (
              <Line key={kind} name={GUESTS[kind].name} does={GUESTS[kind].does} />
            ))}
          </dl>
          <div className={styles.deals}>
            <button type="button" className={styles.main} onClick={close}>
              {t('GOT IT')}
            </button>
          </div>
        </div>
      </Pane>
    )
  }
  return (
    <Pane title={t('MENU')} onClose={close} className={styles.sheet}>
      <div className={styles.list}>
        <p>
          {view.side === 0 ? t('You build, {name} sends.', { name: other }) : view.side === 1 ? t('{name} builds, you send.', { name }) : t('{name} builds, {other} sends.', { name, other })}
        </p>
        {company && <p className={styles.quiet}>{t('The night goes on while this is open.')}</p>}
        <div className={styles.deals}>
          <button type="button" className={styles.main} onClick={close}>
            {t('BACK TO IT')}
          </button>
          <button type="button" onClick={() => desk.openWindow('help')}>
            {t('WHO IS WHO')}
          </button>
        </div>
        <div className={styles.deals}>
          <button type="button" aria-pressed={view.speed === 2} onClick={() => desk.speed()}>
            {view.speed === 2 ? t('NORMAL SPEED') : t('TWICE AS FAST')}
          </button>
          <button type="button" aria-pressed={!desktop.loud} onClick={() => desk.mute()}>
            {desktop.loud ? t('SOUND OFF') : t('SOUND ON')}
          </button>
          <button type="button" onClick={() => desk.giveUp()}>
            {t('GIVE UP')}
          </button>
        </div>
      </div>
    </Pane>
  )
}

function Line({ name, does }: { name: string; does: string }) {
  return (
    <>
      <dt>{t.any(name)}</dt>
      <dd>{t.any(does)}</dd>
    </>
  )
}
