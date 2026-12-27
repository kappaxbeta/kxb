import { ITEMS, type Item } from '../race'

/** What is in the slot, as one drawing each. Lines only, in the item's own colour. */
const DRAWN: Record<Item, React.ReactNode> = {
  nitro: <path d="M13 3 5 14h5l-1 7 9-12h-6z" />,
  triple: <path d="M7 4 3 11h3l-1 5 5-8H7zM13 7l-4 7h3l-1 5 5-8h-3zM19 9l-4 7h3l-1 5 5-8h-3z" />,
  pulse: (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  seeker: (
    <>
      <path d="M12 2 17 20l-5-4-5 4z" />
      <path d="M2 12h3M19 12h3" />
    </>
  ),
  mine: (
    <>
      <circle cx="12" cy="13" r="5" />
      <path d="M12 8V3M12 18v4M7 13H2M17 13h5M8.5 9.5 5 6M15.5 9.5 19 6M8.5 16.5 5 20M15.5 16.5 19 20" />
    </>
  ),
  shield: <path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z" />,
  star: <path d="m12 2 3 7 7 .6-5.400 4.700L18.300 21 12 17.200 5.700 21l1.700-6.700L2 9.600 9 9z" />,
  storm: <path d="M6 13a4 4 0 0 1 .5-8A6 6 0 0 1 18 7a3 3 0 0 1 0 6M12 11l-3 5h4l-2 6" />,
}

export function ItemIcon({ item }: { item: Item }) {
  return (
    <svg viewBox="0 0 24 24" fill={`${ITEMS[item].colour}33`} stroke={ITEMS[item].colour} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {DRAWN[item]}
    </svg>
  )
}
