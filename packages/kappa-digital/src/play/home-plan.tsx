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
  const floor = (stage: { w: number; d: number }) => `${stage.w * 2} × ${stage.d * 2} tiles`
  return (
    <Window
      title="house_plans.exe"
      onClose={() => desk.panel('build')}
      className={goods.panel}
      foot={
        next && (
          <>
            <span className={goods.bits}>{bits} bits</span>
            {[25, 100].map((some) => (
              <button key={some} type="button" className={goods.button} disabled={bits < some || left < some} onClick={() => desk.builder.pay(some)}>
                PAY {some}
              </button>
            ))}
            <button type="button" className={goods.button} disabled={bits < 1} onClick={() => desk.builder.pay(bits)}>
              {bits >= left ? `FINISH IT (${left})` : 'PAY ALL I HAVE'}
            </button>
          </>
        )
      }
    >
      <p className={styles.now}>
        You live in: <b>{now.name}</b> <span>{floor(now)} inside</span>
      </p>
      {next ? (
        <>
          <p className={styles.now}>
            Next: <b>{next.name}</b> <span>{floor(next)} inside</span>
          </p>
          <div className={styles.meter} role="meter" aria-label="Paid so far" aria-valuemin={0} aria-valuemax={next.cost} aria-valuenow={home.paid}>
            <i style={{ width: `${(home.paid / next.cost) * 100}%` }} />
            <span>
              {home.paid} of {next.cost} bits
            </span>
          </div>
          {bits < 25 && <p className={goods.say}>Bits grow on trees. Shake them, then sell the fruit to the vendor on the square.</p>}
        </>
      ) : (
        <p className={goods.say}>There is nothing larger. The architect has gone home, proud and very tired.</p>
      )}
      <h3 className={styles.head}>Walls</h3>
      <div className={styles.colours} role="group" aria-label="Walls">
        {WALLS.map((colour, index) => (
          <button key={colour} type="button" aria-label={`Wall colour ${index + 1}`} aria-pressed={home.wall === index} style={{ background: colour }} onClick={() => desk.builder.wall(index)} />
        ))}
      </div>
      {home.stage > 0 && <Choice name="On the roof" options={ROOFTOPS} chosen={home.roof} onPick={(index) => desk.builder.roof(index)} />}
      <Choice name="Inside" options={STYLE_NAMES} chosen={village.room} onPick={(index) => desk.builder.paper(index)} />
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
            {one}
          </button>
        ))}
      </div>
    </>
  )
}
