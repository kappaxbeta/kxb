import { CARD_ASIDE, CARD_GRID, GameCard } from '@/app/components/game-card'
import type { RailDict } from '@/app/i18n/rail'
import { describeRules } from '@/app/t/[slug]/describe-rules'
import type { ShelfRow } from '@/domain/magazine/shelf'

/**
 * The magazine and the store, on the Arcade's cards.
 *
 * ---------------------------------------------------------------------------
 * Opened where it stands
 * ---------------------------------------------------------------------------
 * A card carries its picture, its name and one loud button. The rest - what the
 * level asks for, putting it out, taking a copy, putting it back - unfolds
 * inside the card rather than in a panel beside it, so which game the buttons
 * are about is never a question, on any width.
 *
 * It draws and nothing else. The state and every verb stay with `XpPicker`,
 * which the Play rail's rows share.
 */
export function XpCards({
  rows,
  open,
  onToggle,
  lead,
  more,
  t,
}: {
  rows: readonly ShelfRow[]
  /** The unfolded card's reference, if any. */
  open: string | null
  onToggle: (ref: string) => void
  /** The loud button, or null for a card that only opens. */
  lead: (row: ShelfRow) => React.ReactNode
  /** What the unfolded card adds. */
  more: (row: ShelfRow) => React.ReactNode
  t: RailDict['shelf']
}) {
  const opened = rows.some((row) => row.ref === open)

  return (
    // While a card is open its neighbours keep their own height, rather than
    // being stretched to match with their buttons pushed to the bottom.
    <ul className={`${CARD_GRID} ${opened ? 'items-start' : ''}`} aria-label={t.shelfLabel}>
      {rows.map((row) => {
        const here = row.ref === open
        return (
          <GameCard
            key={row.ref}
            name={row.name}
            cover={row.xp?.cover ?? null}
            blurb={row.blurb}
            press={{ onPress: () => onToggle(row.ref) }}
            // On the closed card: the point is being told without going looking.
            sticker={
              row.update && (
                <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.15em] text-accent-2">
                  v{row.update.to}
                </span>
              )
            }
            facts={factsOf(row, t)}
            open={here}
            // The level is gone and the entry is not. Still openable: that is
            // where putting the entry back is offered.
            dimmed={row.xp === null}
            more={here && more(row)}
          >
            {lead(row)}
            <button
              type="button"
              onClick={() => onToggle(row.ref)}
              aria-expanded={here}
              aria-label={`${here ? t.close : t.look}: ${row.name}`}
              className={CARD_ASIDE}
            >
              {here ? t.close : t.look}
            </button>
          </GameCard>
        )
      })}
    </ul>
  )
}

/** Whose it is and what its rules are, or what has become of it. */
function factsOf({ xp }: ShelfRow, t: RailDict['shelf']): string {
  if (xp === null) return t.notHereAnyMore
  // The engine's own name, so no dictionary - beside the source, because
  // "p5.js" answers what and not whose.
  const whose = xp.draft ? t.draft : xp.sketch ? `${t.sources[xp.source]} · p5.js` : t.sources[xp.source]
  return `${whose} · ${describeRules(xp, t.rules)}`
}
