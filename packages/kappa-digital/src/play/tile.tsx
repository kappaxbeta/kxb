import type { ReactNode } from 'react'
import { have, nameOf, sortOf, type Item, type Village } from '../village'
import type { Desk } from './desk'
import styles from './goods.module.css'

/** A little picture with a name under it: how anything that can be owned is shown. */
export function Tile({ picture, name, note, onClick, off = false }: { picture: string; name: string; note?: ReactNode; onClick: () => void; off?: boolean }) {
  return (
    <button type="button" className={styles.tile} onClick={onClick} disabled={off}>
      <Picture src={picture} />
      <span className={styles.name}>{name}</span>
      {note !== undefined && <span className={styles.note}>{note}</span>}
    </button>
  )
}
export function Picture({ src }: { src: string }) {
  // A data URL made a moment ago on this very page: there is nothing for an image service to do.
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" width={64} height={64} draggable={false} /> : <span className={styles.blank} />
}
export const pictureOf = (desk: Desk, item: Item): string => desk.theatre?.icons.item(item) ?? ''

const ORDER = { seed: 0, thing: 1, fruit: 2, flower: 3, treat: 4 } as const
export const inPockets = (village: Village): Item[] => (Object.keys(village.pockets) as Item[]).sort((a, b) => ORDER[sortOf(a)] - ORDER[sortOf(b)] || a.localeCompare(b))

/** Everything in the pockets, to choose one thing from. As a present, only what can be given. */
export function PocketGrid({ desk, village, onPick, gifts = false }: { desk: Desk; village: Village; onPick: (item: Item) => void; gifts?: boolean }) {
  return (
    <div className={styles.grid}>
      {inPockets(village).filter((item) => !gifts || sortOf(item) !== 'treat').map((item) => (
        <Tile key={item} picture={pictureOf(desk, item)} name={nameOf(item)} note={`×${have(village, item)}`} onClick={() => onPick(item)} />
      ))}
    </div>
  )
}
