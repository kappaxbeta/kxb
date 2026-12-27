'use server'

import { revalidatePath } from 'next/cache'
import { type UsernameResult, writeUsername } from '@/domain/profile/username-write'
import { createClient } from '@/lib/supabase/server'

/**
 * Change your handle - the web's door to `writeUsername`
 * (`./username-write.ts`), where the rules and the reasoning live so the
 * phone keeps the same ones.
 */
export async function setUsername(username: string): Promise<UsernameResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ok: false, error: 'Sign in to choose a username.' }

  const result = await writeUsername(supabase, user.id, username)
  if (!result.ok) return result

  /**
   * Every page that names you, not just the one the form is on.
   *
   * The handle is what members see each other by in the members list, on task
   * authors, in the event log and over an avatar's head in the lounge - all
   * separate routes with their own caches.
   */
  revalidatePath('/', 'layout')

  return result
}
