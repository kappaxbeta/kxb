import { flagOf, GOOD_COLOURS } from '../scene'
import { t } from '../german'
import type { Game } from '../sim'

/** The war that START would begin, small enough for a card: planets in their owners' colours and the rocks between them. */
export function GalaxyMap({ game, className }: { game: Game; className?: string }) {
  return (
    <svg viewBox="-56 -56 112 112" className={className} role="img" aria-label={t('{n} planets', { n: game.planets.length })}>
      {[18, 34, 50].map((r) => (
        <circle key={r} r={r} fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.8" />
      ))}
      {game.rocks.map((one) => (
        <path key={one.id} d={`M${one.x - 2} ${one.y}l2-2.4 2 2.4-2 2.4z`} fill={GOOD_COLOURS[one.good]} />
      ))}
      {game.planets.map((one) => (
        <circle key={one.id} cx={one.x} cy={one.y} r={one.owner >= 0 ? 6 : 4} fill={one.owner >= 0 ? flagOf(one.owner) : '#3a2a78'} stroke="#fff" strokeWidth={one.owner === 0 ? 2 : 0.8} />
      ))}
    </svg>
  )
}
