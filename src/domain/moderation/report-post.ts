import 'server-only'
import { z } from 'zod'
import { writeBlockedReason, type TenantContext } from '@/lib/tenant'
import type { ReportResult } from '@/domain/moderation/report-message'

/**
 * Report a notice on the pinwall - the one copy of the rules.
 *
 * The phone's `POST /api/m/v1/spaces/:slug/board/:id/report` calls this; a web
 * "Report" on the board card would call it too. It is `report-message.ts` for
 * the board, and it differs from it only where a notice is not a chat line:
 *
 * - No chat gate. The board is the space's front page and is there whether
 *   or not chat is on.
 * - Your own notice is refused. You can delete it; reporting it would only
 *   put a row in front of an admin that its author could have settled.
 * - The words are copied into the report (`body`), because the author can
 *   still edit or delete the notice afterwards - see the migration,
 *   20270311000000.
 *
 * As there: a guest writes nothing durable, readable means reportable, and
 * `reported_by` is the caller, stamped here and demanded by the insert policy.
 * Any member may report what they can see; no role is needed to complain.
 */

export const postReportSchema = z.object({
  postId: z.uuid(),
  reason: z
    .string()
    .trim()
    .min(4, 'Say a little about what is wrong')
    .max(500, 'Keep it under 500 characters'),
})

export async function reportPostFor(
  context: TenantContext,
  postId: string,
  reason: string,
): Promise<ReportResult> {
  const parsed = postReportSchema.safeParse({ postId, reason })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid report' }
  }

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context

  const { data: post } = await supabase
    .from('board_posts_read_model')
    .select('id, body, created_by')
    .eq('id', parsed.data.postId)
    .eq('tenant_id', tenant.id)
    .eq('deleted', false)
    .maybeSingle()

  if (!post) return { ok: false, error: 'That post is no longer here' }
  if (post.created_by === user.id) return { ok: false, error: 'That one is yours - you can delete it instead' }

  const { error } = await supabase.from('board_post_reports').insert({
    post_id: post.id,
    tenant_id: tenant.id,
    reported_by: user.id,
    reason: parsed.data.reason,
    body: post.body,
  })

  if (error) {
    // The partial unique index on (post_id, reported_by) where open.
    if (error.code === '23505') {
      return { ok: false, error: 'You have already reported this one — it is in the queue' }
    }
    return { ok: false, error: `Failed to send the report: ${error.message}` }
  }

  return { ok: true }
}
