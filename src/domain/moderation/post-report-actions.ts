'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { recordBackofficeAction } from '@/domain/backoffice/audit'
import { requireBackofficeSection } from '@/lib/backoffice'

/**
 * What a moderator does about a reported pinwall notice: hide it, put it back,
 * or close the report as nothing wrong.
 *
 * The chat queue's three verbs (`hideChatMessage`, `unhideChatMessage`,
 * `dismissMessageReport` in `actions.ts`), for the board, and in their own file
 * rather than a fourth section of that one. Hiding never deletes: the notice
 * stays in the log and the read model, its author still has it, and
 * `listBoardPosts` leaves it off every board. Upholding one report about a
 * notice answers all of them. Every verb is audited under `reports`.
 */

export type PostModerationResult = { ok: true } | { ok: false; error: string }

const hideSchema = z.object({
  postId: z.uuid(),
  reason: z.string().trim().min(4, 'Say a little about why').max(500, 'Keep it under 500 characters'),
})

export async function hideBoardPost(postId: string, reason: string): Promise<PostModerationResult> {
  const parsed = hideSchema.safeParse({ postId, reason })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid takedown' }

  const { user, admin } = await requireBackofficeSection('reports', 'write')

  const { error } = await admin
    .from('hidden_board_posts')
    .upsert({ post_id: parsed.data.postId, reason: parsed.data.reason, hidden_by: user.id }, { onConflict: 'post_id' })
  if (error) return { ok: false, error: `Failed to hide it: ${error.message}` }

  await admin
    .from('board_post_reports')
    .update({ status: 'upheld', resolved_by: user.id, resolved_at: new Date().toISOString() })
    .eq('post_id', parsed.data.postId)
    .eq('status', 'open')

  await recordBackofficeAction({
    actor: user,
    section: 'reports',
    action: 'post.hide',
    summary: `Hid board post ${parsed.data.postId}`,
    detail: { postId: parsed.data.postId, reason: parsed.data.reason },
  })

  revalidatePath('/ovaloffice/reports')
  return { ok: true }
}

export async function unhideBoardPost(postId: string): Promise<PostModerationResult> {
  const parsed = z.uuid().safeParse(postId)
  if (!parsed.success) return { ok: false, error: 'Invalid post' }

  const { user, admin } = await requireBackofficeSection('reports', 'write')

  const { error } = await admin.from('hidden_board_posts').delete().eq('post_id', parsed.data)
  if (error) return { ok: false, error: `Failed to restore it: ${error.message}` }

  await recordBackofficeAction({
    actor: user,
    section: 'reports',
    action: 'post.unhide',
    summary: `Restored board post ${parsed.data}`,
    detail: { postId: parsed.data },
  })

  revalidatePath('/ovaloffice/reports')
  return { ok: true }
}

export async function dismissPostReport(reportId: string): Promise<PostModerationResult> {
  const parsed = z.uuid().safeParse(reportId)
  if (!parsed.success) return { ok: false, error: 'Invalid report' }

  const { user, admin } = await requireBackofficeSection('reports', 'write')

  const { error } = await admin
    .from('board_post_reports')
    .update({ status: 'dismissed', resolved_by: user.id, resolved_at: new Date().toISOString() })
    .eq('id', parsed.data)
    .eq('status', 'open')
  if (error) return { ok: false, error: `Failed to dismiss: ${error.message}` }

  await recordBackofficeAction({
    actor: user,
    section: 'reports',
    action: 'post.dismiss',
    summary: `Dismissed board post report ${parsed.data}`,
    detail: { reportId: parsed.data },
  })

  revalidatePath('/ovaloffice/reports')
  return { ok: true }
}
