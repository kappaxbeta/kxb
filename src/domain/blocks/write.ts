import 'server-only'
import { z } from 'zod'
import type { Client } from '@/es/store'

/**
 * Blocking and unblocking somebody - the one copy, for the web's Server Actions
 * (`actions.ts`) and the phone's `/api/m/v1/me/blocks` alike.
 *
 * Each door brings its own signed-in client: cookies on the web, a bearer token
 * on the phone. Both are RLS-scoped, so `blocked_users`' own policies decide
 * that the row is the caller's; this file only decides what a sentence says.
 *
 * Idempotent by upsert rather than by "insert and forgive 23505": pressing
 * block twice is not an error and should not read as one.
 */

export type BlockResult = { ok: true } | { ok: false; error: string }

export const blockTargetSchema = z.object({ userId: z.uuid() })

export async function blockFor(
  supabase: Client,
  me: string,
  userId: string,
): Promise<BlockResult> {
  const parsed = blockTargetSchema.safeParse({ userId })
  if (!parsed.success) return { ok: false, error: 'Not somebody who can be blocked' }

  // The check constraint says the same; this says it in a sentence.
  if (parsed.data.userId === me) return { ok: false, error: 'You cannot block yourself' }

  const { error } = await supabase.from('blocked_users').upsert(
    { blocker_id: me, blocked_id: parsed.data.userId },
    { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true },
  )

  if (error) return { ok: false, error: `Could not block: ${error.message}` }
  return { ok: true }
}

export async function unblockFor(
  supabase: Client,
  me: string,
  userId: string,
): Promise<BlockResult> {
  const parsed = blockTargetSchema.safeParse({ userId })
  if (!parsed.success) return { ok: false, error: 'Not somebody who can be unblocked' }

  const { error } = await supabase
    .from('blocked_users')
    .delete()
    .eq('blocker_id', me)
    .eq('blocked_id', parsed.data.userId)

  if (error) return { ok: false, error: `Could not unblock: ${error.message}` }
  return { ok: true }
}
