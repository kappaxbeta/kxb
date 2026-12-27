'use server'

import { requireTenant } from '@/lib/tenant'
import { reportPostFor } from '@/domain/moderation/report-post'
import type { ReportResult } from '@/domain/moderation/report-message'

/**
 * The web's "Report" on a pinwall notice.
 *
 * A Server Action, so a cookie session; the phone reaches the same rules
 * through `/api/m/v1/spaces/:slug/board/:id/report`. Nothing is decided here -
 * `reportPostFor` is the one copy - and guests are let through the door only so
 * that the refusal they get is its sentence rather than a redirect.
 */
export async function reportBoardPost(slug: string, postId: string, reason: string): Promise<ReportResult> {
  const context = await requireTenant(slug, { guests: true })
  return reportPostFor(context, postId, reason)
}
