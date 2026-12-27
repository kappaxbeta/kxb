'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { recordBackofficeAction } from '@/domain/backoffice/audit'
import { requireBackofficeSection } from '@/lib/backoffice'

/**
 * What an admin does with a space report: say it was dealt with, or that there
 * was nothing to deal with.
 *
 * Unlike a message there is no single switch to flip - "the space" is a lobby,
 * rooms, a name and the people in it - so resolving is a record that somebody
 * looked and acted (a hidden message, a closed account, a word with the owner),
 * and the action itself happens wherever it belongs. Both verdicts are audited.
 */

export type SpaceReportVerdict = { ok: true } | { ok: false; error: string }

export async function settleSpaceReport(
  reportId: string,
  verdict: 'resolved' | 'dismissed',
): Promise<SpaceReportVerdict> {
  const parsed = z.uuid().safeParse(reportId)
  if (!parsed.success) return { ok: false, error: 'Invalid report' }
  if (verdict !== 'resolved' && verdict !== 'dismissed') return { ok: false, error: 'Invalid verdict' }

  const { user, admin } = await requireBackofficeSection('reports', 'write')

  const { error } = await admin
    .from('space_reports')
    .update({ status: verdict, resolved_by: user.id, resolved_at: new Date().toISOString() })
    .eq('id', parsed.data)
    .eq('status', 'open')

  if (error) return { ok: false, error: `Failed to update: ${error.message}` }

  await recordBackofficeAction({
    actor: user,
    section: 'reports',
    action: verdict === 'resolved' ? 'space.resolve' : 'space.dismiss',
    summary: `${verdict === 'resolved' ? 'Resolved' : 'Dismissed'} space report ${parsed.data}`,
    detail: { reportId: parsed.data },
  })

  revalidatePath('/ovaloffice/reports')
  return { ok: true }
}
