import { useState } from 'react'
import { t } from '../german'
import { have, kindOf, nameOf, needsOf, PLANTS, priceOf, SHAPE_KINDS, SHAPES, sortOf, STOCK, worthOf, type Item, type ShapeKind } from '../village'
import type { Desk, Desktop } from './desk'
import styles from './goods.module.css'
import { inPockets, pictureOf, PocketGrid, Tile } from './tile'
import { Window } from './window'

/** The pockets, the vendor and the box of shapes: three windows full of little pictures. */
export function Pockets({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  return (
    <Window title={t('pockets.exe')} onClose={() => desk.panel('pockets')} className={styles.panel}>
      {inPockets(desktop.village).length === 0 ? (
        <p className={styles.say}>{t('Nothing in here but lint, and the lint is only rendered. The vendor on the square has seeds.')}</p>
      ) : (
        <PocketGrid desk={desk} village={desktop.village} onPick={(item) => desk.take(item)} />
      )}
    </Window>
  )
}

type Side = 'trees' | 'flowers' | 'things' | 'sell'
const sideOf = (item: Item): Side => (sortOf(item) === 'thing' ? 'things' : PLANTS[kindOf(item)].tree ? 'trees' : 'flowers')

export function Shop({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const [side, setSide] = useState<Side>('trees')
  const { village } = desktop
  const stock = side === 'sell' ? [] : STOCK.filter((item) => sideOf(item) === side)
  const short = stock.some((item) => needsOf(item) <= village.peak && village.bits < priceOf(item))
  const crops = (Object.keys(village.pockets) as Item[]).filter((item) => sortOf(item) === 'fruit' || sortOf(item) === 'flower')
  const others = (Object.keys(village.pockets) as Item[]).filter((item) => !crops.includes(item) && sortOf(item) !== 'treat')
  return (
    <Window
      title={t('vendor.exe')}
      onClose={() => desk.panel('shop')}
      className={styles.panel}
      foot={
        <>
          <span className={styles.bits}>{t('{n} bits', { n: village.bits })}</span>
          <button type="button" className={styles.button} disabled={crops.length === 0} onClick={() => desk.sellCrops()}>
            {t('SELL ALL FRUIT AND FLOWERS')}
          </button>
        </>
      }
    >
      <div className={styles.tabs} role="tablist">
        {(['trees', 'flowers', 'things', 'sell'] as const).map((one) => (
          <button key={one} type="button" role="tab" aria-selected={side === one} className={styles.tab} onClick={() => setSide(one)}>
            {t.any(one.toUpperCase())}
          </button>
        ))}
      </div>
      {side === 'sell' && crops.length + others.length === 0 && <p className={styles.say}>{t('You have nothing I want. I say that with a smile, because it is painted on.')}</p>}
      {short && <p className={styles.say}>{desk.tip()}</p>}
      <div className={styles.grid}>
        {side === 'sell'
          ? [...crops, ...others].map((item) => <Tile key={item} picture={pictureOf(desk, item)} name={`${nameOf(item)} ×${have(village, item)}`} note={`+${worthOf(item)}`} onClick={() => desk.sell(item)} />)
          : stock.map((item) => {
              const locked = needsOf(item) > village.peak
              return <Tile key={item} picture={pictureOf(desk, item)} name={nameOf(item)} note={locked ? t('SIGNAL {n}', { n: needsOf(item) }) : t('{n} bits', { n: priceOf(item) })} off={locked || village.bits < priceOf(item)} onClick={() => desk.buy(item)} />
            })}
      </div>
    </Window>
  )
}

export function ShapeBox({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  return (
    <Window
      title={t('shape_lab.exe')}
      onClose={() => desk.panel('lab')}
      className={styles.low}
      foot={
        <>
          <span className={styles.bits}>{t('{n} bits', { n: desktop.village.bits })}</span>
          <span className={styles.hint}>{t('Scrap a shape and you get all of its bits back.')}</span>
          {desktop.scrapped > 0 && (
            <button type="button" className={styles.button} disabled={desktop.village.bits < desktop.scrapped} onClick={() => desk.workshop.unscrap()}>
              {t('UNDO SCRAP (−{n})', { n: desktop.scrapped })}
            </button>
          )}
        </>
      }
    >
      <div className={styles.row}>
        {SHAPE_KINDS.map((kind: ShapeKind) => (
          <Tile key={kind} picture={desk.theatre?.icons.shape(kind) ?? ''} name={t.any(SHAPES[kind].name)} note={t('{n} bits', { n: SHAPES[kind].price })} off={desktop.village.bits < SHAPES[kind].price} onClick={() => desk.makeShape(kind)} />
        ))}
      </div>
    </Window>
  )
}
