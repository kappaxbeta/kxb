'use client'

import Link from 'next/link'
import { useLocale } from '@/app/i18n/locale-context'
import { workspaceDict } from '@/app/i18n/workspace'
import { useInsideApp } from '@/lib/inside-app'

/**
 * The way back to the XO studio, inside the phone app only.
 *
 * The app opens the studio and Pages is a door in it, so there is a page behind
 * this one - and no rail and no browser bar to get to it with. On the web the
 * rail is right there, and this draws nothing.
 */
export function StudioBack({ slug }: { slug: string }) {
  const t = workspaceDict(useLocale()).studio
  if (!useInsideApp()) return null

  return (
    <Link
      href={`/t/${slug}/studio?only=xo`}
      className="flex min-h-11 items-center px-4 text-sm text-ink-muted transition hover:text-ink"
    >
      ‹ {t.xoStudio}
    </Link>
  )
}
