import 'server-only'
import { z } from 'zod'
import { findWorld } from '@/domain/worlds/queries'
import { reportReason } from '@/domain/worlds/reports'
import type { TenantContext } from '@/lib/tenant'

export type WorldReported = { ok: true; moderation: boolean } | { ok: false; error: string }

const idSchema = z.uuid()

/** `reportWorld`'s rules, for both doors: the web's action and the phone's route. */
export async function reportWorldFor(
  supabase: TenantContext['supabase'],
  userId: string,
  input: { id: string; reason: string; note?: string },
): Promise<WorldReported> {
  if (!idSchema.safeParse(input.id).success) return { ok: false, error: 'No such world' }

  const reason = reportReason(input.reason)
  if (!reason) return { ok: false, error: 'Pick what is wrong with it' }

  const note = (input.note ?? '').trim().slice(0, 500)

  // Readable means reportable. If the select policy hides it there is nothing
  // here to complain about - the same rule `reportWorld` in the moderation
  // actions follows for a battlefield.
  const world = await findWorld(supabase, input.id)
  if (!world) return { ok: false, error: 'No such world' }

  const { error } = await supabase
    .from('published_world_reports')
    .upsert(
      {
        world_id: input.id,
        reported_by: userId,
        reason: reason.id,
        note: note || null,
      },
      { onConflict: 'world_id,reported_by' },
    )

  if (error) return { ok: false, error: `Could not send that: ${error.message}` }

  return { ok: true, moderation: reason.moderation === true }
}
