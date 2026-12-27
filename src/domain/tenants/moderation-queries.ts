import 'server-only'
import type { Client } from '@/es/store'

/**
 * Who moderates a space, and who is timed out of it right now.
 *
 * Read as the caller, so the answer is what they may know: every member sees
 * the moderators, while a timeout is visible to its subject and to those who
 * may lift it (owners, admins, moderators) - a plain member reading the roster
 * sees nobody timed out, which is the point. See 20270305000000.
 *
 * Failing quietly to "nobody" on a read error, like the door's own timeout
 * read: this decorates a list, and a hiccup here must not take the roster away.
 */
export async function readModeration(
  supabase: Client,
  tenantId: string,
): Promise<{ moderators: Set<string>; timedOut: Map<string, string> }> {
  const [moderators, timeouts] = await Promise.all([
    supabase.from('tenant_moderators').select('user_id').eq('tenant_id', tenantId),
    supabase
      .from('tenant_timeouts')
      .select('user_id, until')
      .eq('tenant_id', tenantId)
      .gt('until', new Date().toISOString()),
  ])
  return {
    moderators: new Set((moderators.data ?? []).map((row) => row.user_id)),
    timedOut: new Map((timeouts.data ?? []).map((row) => [row.user_id, row.until])),
  }
}

