import 'server-only'
import { z } from 'zod'
import { chatOpen, writeBlockedReason, type TenantContext } from '@/lib/tenant'

/**
 * Report a chat message - the one copy of the rules, for both doors.
 *
 * The web's `reportChatMessage` (a Server Action, cookie session) and the
 * phone's `/api/m/v1/spaces/:slug/chat/:messageId/report` (bearer token) both
 * resolve a `TenantContext` their own way and then call this. What lives here
 * is everything that must not differ between them:
 *
 * - Both chat gates, re-asked: a space that turned chat off has no reporting
 *   endpoint open on it either.
 * - `writeBlockedReason`: a guest writes nothing durable, and a report is
 *   durable. The insert policy underneath says the same.
 * - Readable means reportable. If the select policy hides the message - another
 *   space's, or one already taken down - there is nothing to complain about.
 * - `reported_by` is the caller's own id, stamped here and demanded again by
 *   the insert policy, so it can never be somebody else's.
 *
 * Any member may report any message they can see, with no role check: needing
 * to be an admin to complain about something said to you would defeat it.
 */

export type ReportResult = { ok: true } | { ok: false; error: string }

export const messageReportSchema = z.object({
  messageId: z.uuid(),
  reason: z
    .string()
    .trim()
    .min(4, 'Say a little about what is wrong')
    .max(500, 'Keep it under 500 characters'),
})

export async function reportMessageFor(
  context: TenantContext,
  messageId: string,
  reason: string,
): Promise<ReportResult> {
  const parsed = messageReportSchema.safeParse({ messageId, reason })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid report' }
  }

  if (!chatOpen(context)) return { ok: false, error: 'Chat is off in this space' }

  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context

  const { data: message } = await supabase
    .from('chat_messages_read_model')
    .select('id')
    .eq('id', parsed.data.messageId)
    .eq('tenant_id', tenant.id)
    .maybeSingle()

  if (!message) return { ok: false, error: 'That message is no longer here' }

  const { error } = await supabase.from('chat_message_reports').insert({
    message_id: parsed.data.messageId,
    reported_by: user.id,
    tenant_id: tenant.id,
    reason: parsed.data.reason,
  })

  if (error) {
    // The partial unique index on (message_id, reported_by) where open.
    if (error.code === '23505') {
      return { ok: false, error: 'You have already reported this one — it is in the queue' }
    }
    return { ok: false, error: `Failed to send the report: ${error.message}` }
  }

  return { ok: true }
}
