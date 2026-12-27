'use server'

import { revalidatePath } from 'next/cache'
import { MAX_WIRINGS, readWiring, type Wiring } from '@kxb/gamepad/wiring'
import { recordBackofficeAction } from '@/domain/backoffice/audit'
import { readWirings } from '@/domain/gamepad/wirings'
import { requireBackofficeSection } from '@/lib/backoffice'
import type { Json } from '@/lib/supabase/database.types'

export type WiringResult = { ok: true } | { ok: false; error: string }

const isId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(id)

async function record(actor: { id: string; email?: string | null }, action: string, summary: string, id: string, wiring?: Wiring) {
  await recordBackofficeAction({ actor, section: 'gamepad', action, summary, detail: wiring ? { id, wiring } : { id } })
  revalidatePath('/ovaloffice/gamepad/wiring')
}

export async function saveWiring(id: string, raw: unknown): Promise<WiringResult> {
  const { user, admin } = await requireBackofficeSection('gamepad', 'write')
  const wiring = readWiring(raw)
  if (!isId(id) || !wiring) return { ok: false, error: 'It needs a name, and a stick with two different axes.' }

  const others = (await readWirings(admin)).filter((one) => one.id !== id)
  if (others.length >= MAX_WIRINGS) return { ok: false, error: `There are ${MAX_WIRINGS} already.` }
  // Two for one joystick would be a coin toss.
  const twin = others.find((one) => one.wiring.match.toLowerCase() === wiring.match.toLowerCase())
  if (twin) return { ok: false, error: `“${twin.wiring.name}” is already for ${wiring.match ? `“${wiring.match}”` : 'every other joystick'}.` }

  const { error } = await admin
    .from('joystick_wirings')
    .upsert({ id, wiring: wiring as unknown as Json, updated_by: user.id, updated_at: new Date().toISOString() }, { onConflict: 'id' })
  if (error) return { ok: false, error: `Could not save that: ${error.message}` }
  await record(user, 'joystick.wire', `Wrote down how a joystick is wired: ${wiring.name}`, id, wiring)
  return { ok: true }
}

export async function removeWiring(id: string): Promise<WiringResult> {
  const { user, admin } = await requireBackofficeSection('gamepad', 'write')
  if (!isId(id)) return { ok: false, error: 'That is not a joystick.' }
  const { error } = await admin.from('joystick_wirings').delete().eq('id', id)
  if (error) return { ok: false, error: `Could not remove that: ${error.message}` }
  await record(user, 'joystick.forget', `Took back how a joystick is wired: ${id}`, id)
  return { ok: true }
}
