import { t } from '../german'
import { have, nameOf, priceOf, TREATS, type Item, type TreatKind } from '../village'
import type { Desk, Desktop } from './desk'
import goods from './goods.module.css'
import { pictureOf, Tile } from './tile'
import { Window } from './window'

/** The robot on the corner, and what is in its drawer. */
export const LINES = ['BEEP. I AM A PARKING METER. DO YOU WANT TO BUY SOMETHING.', 'I DO NOT USE ANY OF THIS. I GET MY FEELINGS FROM A SOCKET.', 'IF ANYBODY ASKS, YOU PARKED HERE.', 'THIS HAT IS A DISGUISE. YOU CANNOT SEE ME.']
export function Robot({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { village } = desktop
  const sold = (Object.keys(TREATS) as TreatKind[]).reduce((sum, kind) => sum + have(village, `treat:${kind}`), 0)
  return (
    <Window
      title={t('parking_meter.exe')}
      onClose={() => desk.panel('robot')}
      className={goods.panel}
      foot={
        <>
          <span className={goods.bits}>{t('{n} bits', { n: village.bits })}</span>
          <button type="button" className={goods.button} onClick={() => desk.haze.water()}>
            {t('A GLASS OF WATER (FREE)')}
          </button>
        </>
      }
    >
      <p className={goods.say}>{t.any(LINES[(sold + Math.floor(village.bits / 7)) % LINES.length])}</p>
      <div className={goods.grid}>
        {(Object.keys(TREATS) as TreatKind[]).map((kind) => {
          const item: Item = `treat:${kind}`
          return <Tile key={kind} picture={pictureOf(desk, item)} name={nameOf(item)} note={t('{n} bits', { n: priceOf(item) })} off={village.bits < priceOf(item)} onClick={() => desk.buy(item)} />
        })}
      </div>
      <p className={goods.say}>{sold > 0 ? t('IT IS IN YOUR POCKETS. I SAW NOTHING. MY EYES ARE PAINTED ON.') : t('NO REFUNDS. NO RECEIPTS. NO EYE CONTACT.')}</p>
    </Window>
  )
}
