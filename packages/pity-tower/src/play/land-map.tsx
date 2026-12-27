import { HIGH, landOf, WIDE } from '../sim'
import { GATE_COLOURS } from '../scene'

/** The road on a card: two ways in, one way out. */
export function LandMap({ seed, className }: { seed: number; className?: string }) {
  const land = landOf(seed)
  const [x, y] = land.tower
  return (
    <svg className={className} viewBox={`-0.5 -0.5 ${WIDE + 1} ${HIGH}`} aria-hidden="true">
      {land.ground.map((kind, index) =>
        kind === 'pool' || kind === 'glow' ? <rect key={index} x={(index % WIDE) - 0.3} y={Math.floor(index / WIDE) - 0.3} width={0.6} height={0.6} fill={kind === 'pool' ? '#4a6cc4' : '#ffd45c'} /> : null,
      )}
      {land.roads.map(({ cells }, gate) => (
        <polyline key={gate} points={cells.map((cell) => cell.join(',')).join(' ')} fill="none" stroke={GATE_COLOURS[gate]} strokeWidth={0.42} strokeLinejoin="round" strokeDasharray={gate === 1 ? '1 0.7' : undefined} />
      ))}
      <rect x={x - 0.5} y={y - 1.2} width={1} height={2.4} fill="#fff" />
    </svg>
  )
}
