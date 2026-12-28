import { t, type Words } from '../german'
import { SHAPES, STANCES, type Shape, type Stance } from '../sim'
import type { Desk } from './desk'
import styles from './hud.module.css'
import type { View } from './view'

/**
 * Picking people out and telling them how to fight. One tap on a kind takes all
 * of it, FRAME turns the next drag into a box, and once somebody is chosen the
 * second row appears: what they do by themselves, and the shape they walk in.
 */
const STANCE: Record<Stance, { name: Words; does: Words }> = {
  attack: { name: 'ATTACK', does: 'Goes and finds the enemy' },
  guard: { name: 'GUARD', does: 'Fights whoever comes near, then goes back' },
  hold: { name: 'HOLD', does: 'Does not move an inch' },
}
const SHAPE: Record<Shape, string> = {
  square: 'M3 3h3v3H3zM10 3h3v3h-3zM3 10h3v3H3zM10 10h3v3h-3z',
  diamond: 'M6.5 1h3v3h-3zM1 6.5h3v3H1zM12 6.5h3v3h-3zM6.5 12h3v3h-3zM6.5 6.5h3v3h-3z',
  wedge: 'M6.5 2h3v3h-3zM3.5 6.5h3v3h-3zM9.5 6.5h3v3h-3zM1 11h3v3H1zM12 11h3v3h-3z',
  line: 'M0 6.5h3v3H0zM4.3 6.5h3v3h-3zM8.6 6.5h3v3h-3zM13 6.5h3v3h-3z',
}

export function ArmyBar({ view, desk }: { view: View; desk: Desk }) {
  const { here, ui } = view
  if (ui.tab === 'galaxy' || ui.tool) return null
  const kinds = (ui.tab === 'orbit' ? here.ships : here.troops).filter((one) => one.own > 0)
  const landing = ui.tab === 'orbit' && !here.mine && here.aboard > 0
  if (kinds.length === 0 && !landing) return null
  return (
    <div className={styles.army}>
      {landing && <Landing view={view} desk={desk} />}
      {here.chosen > 0 && (
        <div className={styles.orders}>
          <div role="group" aria-label={t('How they fight')}>
            {STANCES.map((stance) => (
              <button key={stance} type="button" title={t(STANCE[stance].does)} aria-pressed={here.stance === stance} data-stance={stance} onClick={() => desk.stance(stance)}>
                {t(STANCE[stance].name)}
              </button>
            ))}
          </div>
          <div role="group" aria-label={t('Formation')}>
            {SHAPES.map((shape) => (
              <button key={shape} type="button" title={t(shape)} aria-label={t(shape)} aria-pressed={ui.shape === shape} onClick={() => desk.set({ shape })}>
                <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d={SHAPE[shape]} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={styles.kinds}>
        {kinds.map((one) => (
          <button key={one.kind} type="button" aria-pressed={one.chosen > 0} onClick={() => desk.chooseKind(one.kind)}>
            <b>{one.chosen > 0 ? `${one.chosen}/${one.own}` : one.own}</b> {one.name}
          </button>
        ))}
        {kinds.length > 0 && (
          <>
            <button type="button" onClick={() => desk.chooseKind(null)}>
              {t('ALL')}
            </button>
            <button type="button" aria-pressed={ui.boxing} onClick={() => desk.set({ boxing: !ui.boxing })} title={t('Then drag a frame round them')}>
              {t('FRAME')}
            </button>
          </>
        )}
        {here.chosen > 0 && (
          <button type="button" aria-label={t('Let them go')} onClick={() => desk.choose([])}>
            ✕
          </button>
        )}
      </div>
      {(ui.boxing || here.chosen > 0) && <p className={styles.hint}>{ui.boxing ? t('Drag a frame round whoever you want.') : t('Tap where they should go, or whom they should go for.')}</p>}
    </div>
  )
}

function Landing({ view, desk }: { view: View; desk: Desk }) {
  const { here } = view
  if (here.landWhy) return <p className={styles.hint}>{here.landWhy}</p>
  return (
    <div className={styles.landing} role="group" aria-label={t('Land {n} troops', { n: here.aboard })}>
      <b>{t('LAND {n}', { n: here.aboard })}</b>
      {(['NORTH', 'EAST', 'SOUTH', 'WEST'] as const).map((side, index) => (
        <button
          key={side}
          type="button"
          onClick={() => {
            if (desk.order({ do: 'land', planet: here.id, side: index })) desk.visit(here.id, 'surface')
          }}
        >
          {t(side)}
        </button>
      ))}
    </div>
  )
}
