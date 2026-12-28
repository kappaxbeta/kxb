import { numeral, spoken } from '@kxb/tongue'
import { t } from '../german'
import { inkOf, SHAPES, SHAPE_COLOURS, type Form, type Shape } from '../village'
import type { Desk, Desktop } from './desk'
import styles from './lab.module.css'
import { Window } from './window'

/** Forming a shape, or a whole sculpture: everything that can be done to it, in reach of one hand. */
const LOOKS = { neon: 'NEON', solid: 'PLASTER', glass: 'GLASS', wire: 'WIRE' } as const

function Dial({ name, value, less, more, desk }: { name: string; value: string; less: Form; more: Form; desk: Desk }) {
  return (
    <div className={styles.dial} role="group" aria-label={name}>
      <button type="button" aria-label={t('{dial} less', { dial: name })} onClick={() => desk.workshop.shape(less)}>
        −
      </button>
      <span>
        <b>{name}</b>
        {value}
      </span>
      <button type="button" aria-label={t('{dial} more', { dial: name })} onClick={() => desk.workshop.shape(more)}>
        +
      </button>
    </div>
  )
}

export function Lab({ desk, desktop, shape }: { desk: Desk; desktop: Desktop; shape: Shape }) {
  const { parts, touch, worth, village } = desktop
  const whole = parts > 1
  const size = (value: number) => `${spoken() === 'de' ? numeral(Math.round(value * 100) / 100) : value.toFixed(2).replace(/\.?0+$/, '')} m`
  return (
    <Window title={whole ? t('sculpture of {n}', { n: parts }) : t('{shape}.shape', { shape: t.any(SHAPES[shape.shape].name).toLowerCase() })} onClose={() => desk.letGo()} className={styles.lab}>
      <div className={styles.dials}>
        <Dial desk={desk} name={t('HEIGHT')} value={size(shape.y)} less={{ move: [0, -0.25, 0] }} more={{ move: [0, 0.25, 0] }} />
        {!whole && (
          <>
            <Dial desk={desk} name={t('SIZE')} value={t('all')} less={{ size: -1 }} more={{ size: 1 }} />
            <Dial desk={desk} name={t('WIDE')} value={size(shape.w)} less={{ stretch: 'w', by: -1 }} more={{ stretch: 'w', by: 1 }} />
            <Dial desk={desk} name={t('TALL')} value={size(shape.h)} less={{ stretch: 'h', by: -1 }} more={{ stretch: 'h', by: 1 }} />
            <Dial desk={desk} name={t('DEEP')} value={size(shape.d)} less={{ stretch: 'd', by: -1 }} more={{ stretch: 'd', by: 1 }} />
          </>
        )}
        <Dial desk={desk} name={t('TURN|how far')} value={`${shape.turn * 15}°`} less={{ turn: -1 }} more={{ turn: 1 }} />
      </div>
      <div className={styles.colours} role="group" aria-label={whole ? t('Colour of the whole sculpture') : t('Colour')}>
        {SHAPE_COLOURS.map((colour, index) => (
          <button key={colour} type="button" aria-label={t('Colour {n}', { n: index + 1 })} aria-pressed={!shape.tint && shape.colour === index} style={{ background: colour }} onClick={() => desk.workshop.shape({ colour: index })} />
        ))}
        <label className={styles.mix} data-on={shape.tint !== undefined || undefined}>
          <input type="color" value={inkOf(shape)} onChange={(event) => desk.workshop.shape({ tint: event.target.value })} />
          <span>{whole ? t('PAINT ALL OF IT') : t('ANY COLOUR')}</span>
          <i style={{ background: inkOf(shape) }} />
        </label>
      </div>
      <div className={styles.keys}>
        <button type="button" onClick={() => desk.workshop.shape({ finish: true })}>
          {t(LOOKS[shape.finish])}
        </button>
        {whole ? (
          <button type="button" onClick={() => desk.workshop.apart()}>
            {t('TAKE APART')}
          </button>
        ) : (
          <button type="button" aria-pressed={shape.lay} onClick={() => desk.workshop.shape({ lay: true })}>
            {t('LAY DOWN')}
          </button>
        )}
        <button type="button" disabled={village.bits < worth} onClick={() => desk.workshop.copy()}>
          {t('COPY −{n}', { n: worth })}
        </button>
        <button type="button" onClick={() => desk.workshop.scrap()}>
          {t('SCRAP +{n}', { n: worth })}
        </button>
        <button type="button" className={styles.combine} disabled={touch === 0} onClick={() => desk.workshop.combine()}>
          {touch > 0 ? t('COMBINE WITH {n} MORE', { n: touch }) : t('COMBINE: MOVE IT TO TOUCH ANOTHER')}
        </button>
        <button type="button" className={styles.done} onClick={() => desk.letGo()}>
          {t('DONE')}
        </button>
      </div>
    </Window>
  )
}
