import { itemOf, type ItemId } from '../village'

/**
 * What a thing looks like in a pocket: the picture the site already keeps of
 * the model, or for a flower - which is built, not fetched, and has no picture -
 * a flower drawn in its own two colours.
 */
export function ItemIcon({ item, className }: { item: ItemId; className?: string }) {
  const icon = itemOf(item)?.icon
  if (!icon) return null
  // eslint-disable-next-line @next/next/no-img-element -- a small thumbnail the site already keeps, in a package that does not know about Next
  if ('thumb' in icon) return <img className={className} src={`/xp/thumbs/${icon.thumb}.webp`} alt="" draggable={false} />
  const [petal, heart] = icon.flower.paint
  const tulip = icon.flower.shape === 'tulip'
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden>
      <path d="M24 46V24" stroke="#3f9d4b" strokeWidth="4" strokeLinecap="round" />
      <path d="M24 38c-9 1-12-4-12-8 6 0 11 2 12 8Zm0-5c8 1 11-3 11-7-5 0-10 2-11 7Z" fill="#55b859" />
      {tulip ? (
        <path d="M13 9c3 2 5 2 7 0 2-3 6-3 8 0 2 2 4 2 7 0v9a11 11 0 0 1-22 0Z" fill={petal} stroke={heart} strokeWidth="1.5" />
      ) : (
        <>
          {[0, 60, 120, 180, 240, 300].map((turn) => (
            <ellipse key={turn} cx="24" cy="8" rx="5" ry="8" fill={petal} stroke="rgb(0 0 0 / 0.12)" transform={`rotate(${turn} 24 17)`} />
          ))}
          <circle cx="24" cy="17" r={icon.flower.shape === 'tall' ? 7 : 5} fill={heart} />
        </>
      )}
    </svg>
  )
}

/** The village's money: a shell. */
export function Shell({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 3c5.5 0 10 4.2 10 9.4 0 2.6-1.6 4.6-3.4 5.6l-1.2 2.5H6.6l-1.2-2.5C3.600 17 2 15 2 12.400 2 7.200 6.500 3 12 3Z" fill="#ffd9c2" stroke="#c9704f" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 4.500V20M7.200 6.200 9.800 20M16.800 6.200 14.200 20M3.800 10.500 7.600 19M20.200 10.500 16.400 19" stroke="#c9704f" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  )
}
