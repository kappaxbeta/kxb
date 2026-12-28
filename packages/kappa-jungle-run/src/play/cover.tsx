'use client'

import { DRAGONS } from '../dragons'
import styles from './cover.module.css'
import type { Desk, Desktop } from './desk'
import { Egg } from './egg'
import { balls, t } from '../german'

/**
 * The first thing there is: him, looking at you, and twelve eggs.
 *
 * He is not a picture on it. The dragon standing there is the one who is about
 * to run, on the stone he starts from, so choosing a colour is watching him
 * change and pressing RUN is watching him turn round and go. The eggs are
 * radio buttons, which is why the arrow keys and Enter work.
 */
export function Cover({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { dragon, dressed, lost, best, bestFound } = desktop
  return (
    <form
      className={styles.cover}
      onSubmit={(event) => {
        event.preventDefault()
        desk.start()
      }}
    >
      <header className={styles.head}>
        <h1 className={styles.title}>
          <span className={styles.name}>KAPPA</span>
          <span className={styles.run}>JUNGLE RUN</span>
        </h1>
        <p className={styles.line}>{t('Run, flap and slide through a jungle that grows as you go. Catch aura balls: a full charge catches you.')}</p>
      </header>

      <div className={styles.foot}>
        <fieldset className={styles.eggs}>
          <legend className={styles.legend}>
            {t('Your Kappa:')} <b>{dragon.name}</b>
            {!dressed && !lost && <span className={styles.soft}>{` ${t('is hatching…')}`}</span>}
            {lost && <span className={styles.soft}>{` ${t('did not hatch. Tap the egg to try again.')}`}</span>}
          </legend>
          <div className={styles.nest}>
            {DRAGONS.map((one) => (
              <label key={one.id} className={styles.egg} title={one.name}>
                <input type="radio" name="kappa" value={one.id} checked={one.id === dragon.id} onChange={() => desk.wear(one)} onClick={() => lost && desk.wear(one)} aria-label={`${one.name}, ${t.any(one.id)}`} />
                <Egg dragon={one} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className={styles.go}>
          <button type="submit" className={styles.start} autoFocus>
            {t('RUN')}
          </button>
          {best > 0 && (
            <p className={styles.best}>
              {t('Best')} <b>{best} m</b>
              <span className={styles.soft}>{` · ${balls(bestFound)}`}</span>
            </p>
          )}
        </div>
      </div>
    </form>
  )
}
