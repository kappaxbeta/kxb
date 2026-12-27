import type { Metadata } from 'next'
import Link from 'next/link'
import { GENERAL } from '@kxb/gamepad/house'
import { LayoutForm } from '@/app/ovaloffice/gamepad/layout-form'
import { padGames } from '@/app/ovaloffice/gamepad/games'
import { EVERY_GAME, readLayouts } from '@/domain/gamepad/layouts'
import { requireBackofficeSection } from '@/lib/backoffice'

export const metadata = { title: 'Gamepad' } satisfies Metadata
export const dynamic = 'force-dynamic'

/**
 * Which button does what, for every game at once and for one game.
 *
 * Which game is in the address, so a link to one can be sent to somebody.
 */
export default async function GamepadPage({ searchParams }: { searchParams: Promise<{ game?: string }> }) {
  const { admin, level } = await requireBackofficeSection('gamepad')
  const [{ game }, games, house] = await Promise.all([searchParams, padGames(admin), readLayouts(admin)])
  const chosen = games.find((one) => one.game === game) ?? null
  const link = (to: string | null, title: string, moved: number) => (
    <Link
      key={to ?? EVERY_GAME}
      href={to ? `/ovaloffice/gamepad?game=${to}` : '/ovaloffice/gamepad'}
      scroll={false}
      aria-current={(chosen?.game ?? null) === to ? 'page' : undefined}
      className="flex items-baseline justify-between gap-3 rounded px-2 py-1.5 text-sm text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100 aria-[current]:bg-neutral-800 aria-[current]:text-neutral-100"
    >
      <span className="min-w-0 truncate">{title}</span>
      {moved > 0 && <span className="shrink-0 text-xs text-amber-300">{moved} moved</span>}
    </Link>
  )

  return (
    <div className="space-y-6">
      <header className="space-y-2 border-b border-neutral-800 pb-4">
        <h1 className="text-lg font-medium">Gamepad</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-neutral-400">
          Where each action starts out on a gamepad or an arcade stick. What is set for one game counts more than
          what is set for every game, and a player who has moved a button keeps it where they put it.
        </p>
        <p className="max-w-2xl text-sm leading-relaxed text-neutral-400">
          Does a joystick answer with the wrong button in every game? Set{' '}
          <Link href="/ovaloffice/gamepad/wiring" className="underline hover:text-neutral-200">
            how it is wired
          </Link>
          .
        </p>
      </header>
      <div className="grid gap-8 md:grid-cols-[15rem_1fr]">
        <nav aria-label="Games" className="max-h-64 overflow-y-auto md:max-h-[70vh]">
          {link(null, 'Every game', Object.keys(house.general).length)}
          <hr className="my-2 border-neutral-800" />
          {games.map((one) => link(one.game, one.title, Object.keys(house.games[one.game] ?? {}).length))}
        </nav>
        {chosen ? (
          <LayoutForm key={chosen.game} game={chosen.game} title={chosen.title} actions={chosen.actions} asked={chosen.asked} house={house} canWrite={level === 'write'} />
        ) : (
          <LayoutForm key={EVERY_GAME} game={EVERY_GAME} title="Every game" actions={GENERAL.map((one) => ({ id: one.on, says: one.on, on: one.on }))} asked={{}} house={house} canWrite={level === 'write'} />
        )}
      </div>
    </div>
  )
}
