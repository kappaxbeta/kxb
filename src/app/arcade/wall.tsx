import Link from 'next/link'
import { CARD_ASIDE, CARD_GRID, CARD_LEAD, GameCard } from '@/app/components/game-card'
import { PadSticker } from '@/app/components/gamepad/sticker'
import type { StoreDict } from '@/app/i18n/store'
import type { ArcadeGame } from '@/domain/xps/arcade'

/**
 * The Arcade: a wall of games with a Play button on every one.
 *
 * The whole picture is the button too - it is what a thumb goes for. The card
 * itself is `GameCard`, which the store and the magazine draw as well.
 *
 * One component for both Arcade pages. The only thing they disagree on is where
 * Play goes: the shop front's own page, or the space's, where you are you.
 */
export function Arcade({
  games,
  playAt,
  t,
}: {
  games: readonly ArcadeGame[]
  /** Where a game is played from this page. */
  playAt: (id: string) => string
  t: StoreDict
}) {
  return (
    <ul className={CARD_GRID}>
      {games.map((game) => (
        <GameCard
          key={game.id}
          name={game.name}
          cover={game.cover}
          blurb={game.blurb}
          press={{ href: playAt(game.id) }}
          sticker={game.gamepad && <PadSticker label={t.gamepad} className="shrink-0" />}
        >
          <Link href={playAt(game.id)} aria-label={`${t.playIt}: ${game.name}`} className={CARD_LEAD}>
            {t.playIt}
          </Link>
          <Link href={`/browse/xp/${game.id}`} aria-label={`${t.openIt}: ${game.name}`} className={CARD_ASIDE}>
            {t.openIt}
          </Link>
        </GameCard>
      ))}
    </ul>
  )
}
