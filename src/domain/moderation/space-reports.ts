import 'server-only'
import { z } from 'zod'
import type { Client } from '@/es/store'
import { writeBlockedReason, type TenantContext } from '@/lib/tenant'

/**
 * Reporting a space - its lobby, its rooms, its name - and reading the queue.
 *
 * The fourth kind of report, beside worlds, chat messages and things somebody
 * made. It exists because those three left the place itself unreportable, and
 * a store reviewer reads "report objectionable content" as covering the room
 * you are standing in. See the migration for the table's shape.
 *
 * The reasons are a short fixed list rather than free text with a minimum
 * length: a phone user who just saw something nasty should be two taps from
 * done. The optional note is where the detail goes.
 */

export const SPACE_REPORT_REASONS = [
  { id: 'offensive', label: 'Offensive or explicit content' },
  { id: 'harassment', label: 'Harassment or hate' },
  { id: 'spam', label: 'Spam or scam' },
  { id: 'other', label: 'Something else' },
] as const

export type SpaceReportReason = (typeof SPACE_REPORT_REASONS)[number]['id']

export const spaceReportSchema = z.object({
  reason: z.enum(['offensive', 'harassment', 'spam', 'other']),
  note: z.string().trim().max(500).optional(),
  roomId: z.uuid().nullish(),
})

export type SpaceReportResult = { ok: true } | { ok: false; error: string }

/**
 * Report the space `context` resolved to. The reporter is the caller; nobody in
 * the space is ever told who it was.
 */
export async function reportSpaceFor(
  context: TenantContext,
  input: unknown,
): Promise<SpaceReportResult> {
  const parsed = spaceReportSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Pick what is wrong' }

  // A guest writes nothing durable; the insert policy says the same.
  const blocked = writeBlockedReason(context)
  if (blocked) return { ok: false, error: blocked }

  const { supabase, tenant, user } = context
  const { error } = await supabase.from('space_reports').insert({
    tenant_id: tenant.id,
    room_id: parsed.data.roomId ?? null,
    reported_by: user.id,
    reason: parsed.data.reason,
    note: parsed.data.note ?? '',
  })

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: 'You have already reported this space — it is in the queue' }
    }
    return { ok: false, error: `Failed to send the report: ${error.message}` }
  }
  return { ok: true }
}

export interface SpaceReportView {
  id: string
  tenantId: string
  slug: string | null
  spaceName: string | null
  roomId: string | null
  reason: string
  note: string
  status: string
  createdAt: string
}

/** The backoffice queue. `admin` is the service-role client; the reporter is not read. */
export async function listSpaceReports(
  admin: Client,
  status: 'open' | 'upheld' | 'dismissed' | 'all' = 'open',
  limit = 50,
): Promise<SpaceReportView[]> {
  let query = admin
    .from('space_reports')
    .select('id, tenant_id, room_id, reason, note, status, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)

  // The page's filter speaks in "upheld"; a space report is "resolved".
  if (status === 'upheld') query = query.eq('status', 'resolved')
  else if (status !== 'all') query = query.eq('status', status)

  const { data, error } = await query
  if (error) throw new Error(`Failed to load space reports: ${error.message}`)
  const rows = data ?? []
  if (rows.length === 0) return []

  const { data: tenants } = await admin
    .from('tenants_read_model')
    .select('id, slug, name')
    .in('id', [...new Set(rows.map((row) => row.tenant_id))])
  const byId = new Map((tenants ?? []).map((t) => [t.id, t]))

  return rows.map((row) => ({
    id: row.id,
    tenantId: row.tenant_id,
    slug: byId.get(row.tenant_id)?.slug ?? null,
    spaceName: byId.get(row.tenant_id)?.name ?? null,
    roomId: row.room_id,
    reason: row.reason,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
  }))
}
