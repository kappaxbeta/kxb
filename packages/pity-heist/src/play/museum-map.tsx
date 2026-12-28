import { useMemo } from 'react'
import { t } from '../german'
import { at, growNight, HIGH, WALL, WIDE } from '../night'
import { HOT, JOB_COLOURS } from '../scene'
import type { View } from './view'

/** The leaflet from the front desk: rooms, red doors, what is worth taking and where the others are. */
export function MuseumMap({ view, className }: { view: View; className?: string }) {
  const { seed } = view
  const night = useMemo(() => growNight(seed), [seed])
  const walls = useMemo(() => {
    let path = ''
    for (let y = 0; y < HIGH; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        let long = 0
        while (x + long < WIDE && night.plan.tiles[at(x + long, y)] === WALL) long += 1
        if (long > 0) path += `M${x} ${y}h${long}v1h${-long}z`
        x += long
      }
    }
    return path
  }, [night])
  const { mat, doors } = night.plan
  return (
    <svg className={className} viewBox={`0 0 ${WIDE} ${HIGH}`} role="img" aria-label={t('Map of the museum')}>
      <rect width={WIDE} height={HIGH} fill="#0b0628" />
      <path d={walls} fill="#7a63d8" />
      <rect x={mat.x} y={mat.y} width={mat.wide} height={mat.high} fill="#4dffb0" />
      {doors.map((door) =>
        door.locked && !view.open[door.id] ? door.tiles.map((tile) => <rect key={`${tile.x}-${tile.y}`} x={tile.x} y={tile.y} width={1} height={1} fill={HOT} />) : null,
      )}
      {view.bags.map((bag, index) => (bag.out ? null : <path key={index} d={`M${bag.x + 0.5} ${bag.y - 0.6}l1.1 1.1l-1.1 1.1l-1.1 -1.1z`} fill="#ffd84a" />))}
      {view.people.map((one) => (
        <circle key={one.id} cx={one.x + 0.5} cy={one.y + 0.5} r={one.me ? 1.15 : 0.95} fill={JOB_COLOURS[one.jobs[0] ?? 'hands']} stroke={one.me ? '#fff' : 'none'} strokeWidth={0.45} />
      ))}
    </svg>
  )
}
