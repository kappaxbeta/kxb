import { gemUrl } from '../art/gem'
import { cellsOf, type Kind } from '../rules/pieces'

/** One piece on its own, for the queue and the pocket. Scales with its box. */
export function Preview({ kind, dim = false }: { kind: Kind | null; dim?: boolean }) {
  if (!kind) return <svg viewBox="0 0 4 2" className="w-full" aria-hidden />

  const cells = cellsOf({ kind, turn: 0, x: 0, y: 0 })
  const xs = cells.map(({ x }) => x)
  const ys = cells.map(({ y }) => y)
  const left = 2 - (Math.min(...xs) + Math.max(...xs) + 1) / 2
  const top = 1 - (Math.min(...ys) + Math.max(...ys) + 1) / 2

  return (
    <svg viewBox="0 0 4 2" className={`w-full ${dim ? 'opacity-35' : ''}`} role="img" aria-label={kind}>
      {cells.map(({ x, y }) => (
        <image
          key={`${x},${y}`}
          href={gemUrl(kind)}
          x={x + left}
          y={y + top}
          width="1"
          height="1"
        />
      ))}
    </svg>
  )
}
