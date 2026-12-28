import Link from 'next/link'
import { CARD_ASIDE, CARD_GRID, CARD_LEAD, GameCard } from '@/app/components/game-card'
import { PadSticker } from '@/app/components/gamepad/sticker'
import type { StoreDict } from '@/app/i18n/store'

/**
 * The store's games, on the Arcade's cards.
 *
 * Everything a card does is a real address, so a level's page can be copied,
 * shared and opened in a new tab - this is the shop front, and that is what
 * people do with it. A game that takes more than one person and a browser has
 * no Play button here, and pressing its picture opens its page instead.
 */

export interface StoreGame {
  id: string
  name: string
  blurb: string | null
  cover: string | null
  href: string
  /** Where to play it right now, or null when it takes more than one person and a browser. */
  playHref: string | null
  gamepad: boolean
  /** What it is built from and what it may do, or null for a game that is code. */
  facts: string | null
}

export function StoreWall({ games, t }: { games: readonly StoreGame[]; t: StoreDict }) {
  return (
    <ul className={CARD_GRID} aria-label={t.shelfLabel}>
      {games.map((game) => (
        <GameCard
          key={game.id}
          name={game.name}
          cover={game.cover}
          blurb={game.blurb}
          press={{ href: game.playHref ?? game.href }}
          sticker={game.gamepad && <PadSticker label={t.gamepad} className="shrink-0" />}
          facts={game.facts}
        >
          {game.playHref && (
            <Link href={game.playHref} aria-label={`${t.playIt}: ${game.name}`} className={CARD_LEAD}>
              {t.playIt}
            </Link>
          )}
          <Link href={game.href} aria-label={`${t.openIt}: ${game.name}`} className={CARD_ASIDE}>
            {t.openIt}
          </Link>
        </GameCard>
      ))}
    </ul>
  )
}
