import type { Metadata } from 'next'
import Link from 'next/link'
import { readWirings } from '@/domain/gamepad/wirings'
import { requireBackofficeSection } from '@/lib/backoffice'
import { Devices } from './devices'

export const metadata = { title: 'How a joystick is wired' } satisfies Metadata
export const dynamic = 'force-dynamic'

/**
 * Which number on a joystick is which button.
 *
 * Apart from what the buttons do, because it is a fact about the cabinet and not
 * about a game: written down once here, every game understands the joystick.
 */
export default async function WiringPage() {
  const { admin, level } = await requireBackofficeSection('gamepad')
  const saved = await readWirings(admin)

  return (
    <div className="space-y-6">
      <header className="space-y-2 border-b border-neutral-800 pb-4">
        <h1 className="text-lg font-medium">How a joystick is wired</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-neutral-400">
          For all games at once. Most joysticks work as they are, and gamepads always do. If the wrong button answers,
          press Set and then the button on the joystick, or type the number somebody sent you. What each button does is
          under{' '}
          <Link href="/ovaloffice/gamepad" className="underline hover:text-neutral-200">
            Gamepad
          </Link>
          .
        </p>
      </header>
      <Devices saved={saved} canWrite={level === 'write'} />
    </div>
  )
}
