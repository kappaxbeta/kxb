import 'server-only'
import { z } from 'zod'
import {
  MAX_REPORT_REASON,
  MAX_REPORT_TITLE,
  MIN_REPORT_REASON,
  REPORT_KINDS,
  type ReportKind,
  tableFor,
} from '@/domain/moderation/content'
import type { ReportResult } from '@/domain/moderation/report-message'
import type { TenantContext } from '@/lib/tenant'

/**
 * Reporting something somebody made - the one copy of the rules, for both
 * doors: the web's `reportContent` action and the phone's bearer routes. Why
 * being able to see it is the whole permission check is argued on the action.
 */

const reportSchema = z.object({
  kind: z.enum(REPORT_KINDS),
  targetId: z.uuid(),
  title: z.string().trim().max(MAX_REPORT_TITLE).optional(),
  reason: z
    .string()
    .trim()
    .min(MIN_REPORT_REASON, 'Say a little about what is wrong')
    .max(MAX_REPORT_REASON, `Keep it under ${MAX_REPORT_REASON} characters`),
})

export async function reportContentFor(
  context: TenantContext,
  input: { kind: string; targetId: string; title?: string; reason: string },
): Promise<ReportResult> {
  const parsed = reportSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid report' }
  }

  const { supabase, tenant, user } = context
  const { kind, targetId, title, reason } = parsed.data

  // Readable means reportable. See the note above about why this runs as the
  // caller rather than as the service role.
  if (!(await exists(supabase, kind, targetId))) {
    return { ok: false, error: 'That is not something you can report' }
  }

  const { error } = await supabase.from('content_reports').insert({
    kind,
    target_id: targetId,
    title: title ?? null,
    reported_by: user.id,
    tenant_id: tenant.id,
    reason,
  })

  if (error) {
    // The one-open-per-reporter index. Reported twice is reported once, and
    // saying so is friendlier than a constraint name.
    if (error.code === '23505') return { ok: false, error: 'You have already reported that' }
    return { ok: false, error: `Failed to report: ${error.message}` }
  }

  return { ok: true }
}

/**
 * Is there such a thing, and may this reader see it?
 *
 * Readable means reportable - see the note above about why this runs as the
 * caller rather than as the service role.
 *
 * The branch is here because four of the five tables key on `id` and
 * `channel_releases_read_model` keys on `episode_id`: a release is one row per
 * episode, and giving it a second identity purely so this lookup could stay
 * one line would be inventing a column to serve a query. The query takes the
 * extra line instead.
 */
async function exists(
  supabase: TenantContext['supabase'],
  kind: ReportKind,
  targetId: string,
): Promise<boolean> {
  const table = tableFor(kind)

  if (table === 'channel_releases_read_model') {
    const { data } = await supabase
      .from(table)
      .select('episode_id')
      .eq('episode_id', targetId)
      .maybeSingle()
    return Boolean(data)
  }

  const { data } = await supabase.from(table).select('id').eq('id', targetId).maybeSingle()
  return Boolean(data)
}
