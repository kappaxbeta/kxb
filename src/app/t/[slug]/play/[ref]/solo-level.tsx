'use client'

import Link from 'next/link'
import type { XpDocument } from '@kxb/xp'
import { useLocale } from '@/app/i18n/locale-context'
import { workspaceDict } from '@/app/i18n/workspace'
import { XpScene } from '@/app/xp/_runtime/scene'

/**
 * A level, with nobody else in it.
 *
 * `rooms/[roomSlug]/xp-room.tsx` without the room: no id to join by, so the
 * runtime opens no channel, and no conversation, because there is nobody to
 * have one with. The way out is the same control in the same corner, for the
 * reason written there - the level owns the row above it.
 */
export function SoloLevel({
  slug,
  xp,
  me,
  avatar,
}: {
  slug: string
  xp: XpDocument
  me: { id: string; name: string }
  avatar?: string
}) {
  const t = workspaceDict(useLocale()).rooms

  return (
    <div className="relative h-viewport-inset w-full overflow-hidden">
      <XpScene xp={xp} me={me} {...(avatar ? { avatar } : {})} />
      <div className="pointer-events-none absolute right-0 top-12 flex justify-end p-4">
        <Link
          href={`/t/${slug}/arcade`}
          className="pointer-events-auto rounded-lg border border-line/60 bg-surface/80 px-3 py-1.5 text-xs backdrop-blur-sm transition hover:border-accent/60"
        >
          {t.leave}
        </Link>
      </div>
    </div>
  )
}
