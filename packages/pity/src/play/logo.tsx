import { gemUrl } from '../art/gem'
import { LOGO } from '../art/logo'
import type { Kind } from '../rules/pieces'

export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 -0.5 13 4.5" className={className} role="img" aria-label="Pity">
      {LOGO.flatMap((row, y) =>
        [...row].map((mark, x) =>
          mark === '.' ? null : (
            <image
              key={`${x},${y}`}
              href={gemUrl(mark as Kind)}
              x={x}
              // The I has not landed yet. It never does.
              y={mark === 'I' ? y - 0.5 : y}
              width="1"
              height="1"
            />
          ),
        ),
      )}
    </svg>
  )
}
