'use client'

import Link from 'next/link'
import { fill } from '@/app/i18n/fill'
import { useLocale } from '@/app/i18n/locale-context'
import { workspaceDict } from '@/app/i18n/workspace'

/**
 * What an archived space looks like from inside.
 *
 * Shown instead of its pages rather than as a banner over them: a banner invites
 * people to keep working and find out one failed save at a time that nothing is
 * being recorded. Archiving is the only way here - a space is never shut over
 * money.
 */
export function WorkspaceDeactivated({ name }: { name: string }) {
  const locale = useLocale()
  const t = workspaceDict(locale).paused

  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <div className="rounded-2xl border border-amber-500/50 bg-surface-raised p-8">
        <h2 className="text-lg font-semibold">{fill(t.heading, { name })}</h2>
        <p className="mt-3 text-sm text-ink-muted">{t.body}</p>
        <p className="mt-6 text-xs text-ink-muted">
          <Link href="/tenants" className="text-accent hover:underline">
            {t.backToSpaces}
          </Link>
        </p>
      </div>
    </div>
  )
}
