import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * A price said to somebody whose screen cannot show one.
 *
 * The phone prints the server's refusal and leaves its button live, so a refusal
 * that names the price is a question and pressing again is the answer. Only the
 * same account, for the same URL, soon after - anything else is asked again.
 */
const QUOTE_MINUTES = 10

export async function rememberQuote(userId: string, slug: string, bucks: number): Promise<void> {
  await createAdminClient()
    .from('space_quotes')
    .upsert({ user_id: userId, slug, bucks, quoted_at: new Date().toISOString() })
}

/** The price this account was just quoted, once. Undefined when it was not. */
export async function takeQuote(userId: string, slug: string): Promise<number | undefined> {
  const since = new Date(Date.now() - QUOTE_MINUTES * 60_000).toISOString()

  // Deleted as it is read, so one answer buys one space.
  const { data } = await createAdminClient()
    .from('space_quotes')
    .delete()
    .eq('user_id', userId)
    .eq('slug', slug)
    .gt('quoted_at', since)
    .select('bucks')
    .maybeSingle()

  return data?.bucks
}
