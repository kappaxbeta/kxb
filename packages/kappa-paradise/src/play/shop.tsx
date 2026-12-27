import { useState } from 'react'
import { itemOf, STOCK } from '../village'
import type { Desk, Hud } from './desk'
import { ItemIcon, Shell } from './item-icon'
import styles from './hud.module.css'

const SHELVES = [
  { id: 'seed', label: 'Flowers' },
  { id: 'tree', label: 'Trees' },
  { id: 'thing', label: 'Things' },
  { id: 'sell', label: 'Sell' },
] as const

/** The stall: three shelves to buy from, and the counter to sell over. */
export function Shop({ hud, desk }: { hud: Hud; desk: Desk }) {
  const [shelf, setShelf] = useState<(typeof SHELVES)[number]['id']>('seed')
  if (!hud.shop) return null
  const selling = hud.pockets.map((slot, index) => ({ slot, index })).filter(({ slot }) => slot && (itemOf(slot.item)?.worth ?? 0) > 0)
  return (
    <div className={styles.veil}>
      <section className={styles.shop} role="dialog" aria-label={`${hud.shop.name}'s stall`}>
        <header className={styles.keeper}>
          <p>
            <b>{hud.shop.name}</b> {hud.shop.text}
          </p>
          <span className={styles.purse}>
            <Shell className={styles.shell} />
            {hud.shells}
          </span>
          <button type="button" className={styles.close} aria-label="Close" onClick={desk.hush}>
            ×
          </button>
        </header>
        <div className={styles.tabs} role="tablist">
          {SHELVES.map((one) => (
            <button key={one.id} type="button" role="tab" aria-selected={shelf === one.id} onClick={() => setShelf(one.id)}>
              {one.label}
            </button>
          ))}
        </div>
        <ul className={styles.rows}>
          {shelf === 'sell'
            ? selling.map(({ slot, index }) => {
                const item = itemOf(slot!.item)!
                return (
                  <li key={index}>
                    <ItemIcon item={item.id} className={styles.icon} />
                    <span className={styles.name}>
                      {item.name}
                      <small>You have {slot!.count}</small>
                    </span>
                    <button type="button" className={styles.price} onClick={() => desk.sell(index, 1)} aria-label={`Sell one ${item.name} for ${item.worth} shells`}>
                      <Shell className={styles.shell} />+{item.worth}
                    </button>
                    {slot!.count > 1 && (
                      <button type="button" className={styles.price} onClick={() => desk.sell(index, slot!.count)} aria-label={`Sell all ${item.name} for ${item.worth * slot!.count} shells`}>
                        All +{item.worth * slot!.count}
                      </button>
                    )}
                  </li>
                )
              })
            : STOCK.map((id) => itemOf(id)!)
                .filter((item) => item.kind === shelf)
                .map((item) => (
                  <li key={item.id}>
                    <ItemIcon item={item.id} className={styles.icon} />
                    <span className={styles.name}>{item.name}</span>
                    <button type="button" className={styles.price} disabled={hud.shells < item.price} onClick={() => desk.buy(item.id)} aria-label={`Buy ${item.name} for ${item.price} shells`}>
                      <Shell className={styles.shell} />
                      {item.price}
                    </button>
                  </li>
                ))}
          {shelf === 'sell' && selling.length === 0 && <li className={styles.none}>Nothing in your pockets to sell. Fruit sells best.</li>}
        </ul>
      </section>
    </div>
  )
}
