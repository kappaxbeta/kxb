import { t } from '../german'
import { nextStage, ROOFTOPS, stageOf, WALLS } from '../village'
import { STYLE_NAMES } from '../scene'
import type { Desk, Desktop } from './desk'
import goods from './goods.module.css'
import styles from './home-plan.module.css'
import { Window } from './window'

/** The plans for the player's own house: what comes next, what it still costs, and what colour it is. */
export function HomePlan({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { village } = desktop
  const { home, bits } = village
  const [now, next] = [stageOf(village), nextStage(village)]
  const left = next ? next.cost - home.paid : 0
  const floor = (stage: { w: number; d: number }) => t('{w} × {d} tiles inside', { w: stage.w * 2, d: stage.d * 2 })
  return (
    <Window
      title={t('house_plans.exe')}
      onClose={() => desk.panel('build')}
      className={goods.panel}
      foot={
        next && (
          <>
            <span className={goods.bits}>{t('{n} bits', { n: bits })}</span>
            {[25, 100].map((some) => (
              <button key={some} type="button" className={goods.button} disabled={bits < some || left < some} onClick={() => desk.builder.pay(some)}>
                {t('PAY {n}', { n: some })}
              </button>
            ))}
            <button type="button" className={goods.button} disabled={bits < 1} onClick={() => desk.builder.pay(bits)}>
              {bits >= left ? t('FINISH IT ({n})', { n: left }) : t('PAY ALL I HAVE')}
            </button>
          </>
        )
      }
    >
      <p className={styles.now}>
        {t('You live in:')} <b>{t.any(now.name)}</b> <span>{floor(now)}</span>
      </p>
      {next ? (
        <>
          <p className={styles.now}>
            {t('Next:')} <b>{t.any(next.name)}</b> <span>{floor(next)}</span>
          </p>
          <div className={styles.meter} role="meter" aria-label={t('Paid so far')} aria-valuemin={0} aria-valuemax={next.cost} aria-valuenow={home.paid}>
            <i style={{ width: `${(home.paid / next.cost) * 100}%` }} />
            <span>{t('{n} of {all} bits', { n: home.paid, all: next.cost })}</span>
          </div>
          {bits < 25 && <p className={goods.say}>{t('Bits grow on trees. Shake them, then sell the fruit to the vendor on the square.')}</p>}
        </>
      ) : (
        <p className={goods.say}>{t('There is nothing larger. The architect has gone home, proud and very tired.')}</p>
      )}
      <h3 className={styles.head}>{t('Walls')}</h3>
      <div className={styles.colours} role="group" aria-label={t('Walls')}>
        {WALLS.map((colour, index) => (
          <button key={colour} type="button" aria-label={t('Wall colour {n}', { n: index + 1 })} aria-pressed={home.wall === index} style={{ background: colour }} onClick={() => desk.builder.wall(index)} />
        ))}
      </div>
      {home.stage > 0 && <Choice name={t('On the roof')} options={ROOFTOPS} chosen={home.roof} onPick={(index) => desk.builder.roof(index)} />}
      <Choice name={t('Inside')} options={STYLE_NAMES} chosen={village.room} onPick={(index) => desk.builder.paper(index)} />
    </Window>
  )
}

function Choice({ name, options, chosen, onPick }: { name: string; options: readonly string[]; chosen: number; onPick: (index: number) => void }) {
  return (
    <>
      <h3 className={styles.head}>{name}</h3>
      <div className={styles.choice} role="group" aria-label={name}>
        {options.map((one, index) => (
          <button key={one} type="button" aria-pressed={chosen === index} className={goods.tab} onClick={() => onPick(index)}>
            {t.any(one)}
          </button>
        ))}
      </div>
    </>
  )
}
