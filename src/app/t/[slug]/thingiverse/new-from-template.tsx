'use client'

import { useRouter } from 'next/navigation'
import { attempt } from '@/app/components/connection'
import type { WorkspaceDict } from '@/app/i18n/workspace'
import { TemplateWindow } from '@/app/t/[slug]/thingiverse/template-window'
import { drawStarter } from '@/domain/thingiverse/starter-actions'

/** The template window, where pressing one makes a new blueprint and opens it. */
export function NewFromTemplate({
  slug,
  sets,
  price,
  onClose,
  t,
}: {
  slug: string
  /** See `TemplateWindow`. */
  sets?: string
  price: number
  onClose: () => void
  t: WorkspaceDict['thingiverse']
}) {
  const router = useRouter()

  return (
    <TemplateWindow
      sets={sets}
      price={price}
      onClose={onClose}
      t={t.templates}
      onUse={async (starter) => {
        const result = await attempt(() => drawStarter(slug, starter.id))
        if (!result.ok) return result.error ?? 'Refused'
        router.push(`/t/${slug}/thingiverse/blueprint/${result.id}`)
        return null
      }}
    />
  )
}
