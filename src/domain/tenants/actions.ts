'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { tenantDecider } from '@/domain/tenants/aggregate'
import {
  changeRoleSchema,
  inviteeKeySchema,
  inviteMemberSchema,
  memberIdSchema,
  renameTenantSchema,
  type TenantCommand,
} from '@/domain/tenants/commands'
import { makeSpace } from '@/domain/tenants/create'
import {
  acceptInvitationFor,
  declineInvitationFor,
} from '@/domain/tenants/invitations'
import { inviteFor } from '@/domain/tenants/invite'
import { isSpaceCapability } from '@/domain/tenants/events'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import { requireUser } from '@/lib/auth'
import { requireTenant } from '@/lib/tenant'

/**
 * Command handlers for the tenant aggregate.
 *
 * Same four steps as the task actions - authenticate, validate, execute,
 * project - with one addition: the actor is stamped from the session here and
 * nowhere else. Every command in this file carries `actorId: user.id`, and no
 * argument the client sends can influence it. The decider then does the actual
 * permission check against the log.
 */

export type ActionResult = { ok: true } | { ok: false; error: string }

function toResult(error: unknown): ActionResult {
  if (error instanceof DomainError) {
    return { ok: false, error: error.message }
  }
  if (error instanceof ConcurrencyError) {
    return {
      ok: false,
      error: 'This space was changed elsewhere. Please try again.',
    }
  }
  throw error
}

/**
 * Run a command against a tenant the caller is already a member of.
 *
 * `requireTenant` proves membership before the command is even built, so a
 * non-member gets a 404 from the page rather than a domain error from the log.
 */
async function dispatch(
  slug: string,
  build: (actorId: string) => TenantCommand,
  // Leaving is the one command that revokes the caller's own access. Asking
  // Next.js to re-render the workspace layout afterwards would run
  // requireTenant() for someone who is no longer a member and blow up with a
  // 404 on the way to a successful redirect.
  options: { revalidateTenant?: boolean } = {},
) {
  const { revalidateTenant = true } = options
  const { user, supabase, tenant } = await requireTenant(slug)

  try {
    await executeCommand({
      supabase,
      decider: tenantDecider,
      tenantId: tenant.id,
      // A tenant's stream id is its tenant id.
      streamId: tenant.id,
      command: build(user.id),
      metadata: { actorId: user.id },
    })
  } catch (error) {
    return toResult(error)
  }

  if (revalidateTenant) revalidatePath(`/t/${slug}`, 'layout')
  return { ok: true } as const
}

/**
 * Create a workspace, and go and stand in it.
 *
 * Three lines, and the two that are not the call are the ones that are about
 * being a browser. Everything that decides whether a space may exist - the
 * visitor-pass refusal, what it costs, the slug claim before the events, the
 * release if the command fails - is in `./create.ts`, because the phone makes
 * the identical space and none of that reasoning would have survived two copies.
 */
export async function createTenant(
  name: string,
  slug: string,
  /** The price on the button that was pressed, or nothing when it was free. */
  bucks?: number,
): Promise<ActionResult> {
  const { user, supabase } = await requireUser()

  const made = await makeSpace(supabase, user, { name, slug, bucks })
  if (!made.ok) return made

  revalidatePath('/tenants')

  /**
   * Into the space itself, not into a surface of it.
   *
   * This pointed at `/tasks`, which has been a 404 since the tasks flag was
   * withdrawn: that route calls `requireFeature(context, 'tasks')` and the flag's
   * fallback is `false` on purpose. So the last step of creating a space - the
   * one moment somebody has just paid for it - ended on a not-found page.
   *
   * The root is the right target rather than another surface with a flag on it:
   * it is the board, it has no flag, and it is already documented as the thing
   * opening a workspace should land you on. See the note on that page.
   */
  redirect(`/t/${made.slug}`)
}

export async function renameTenant(slug: string, name: string): Promise<ActionResult> {
  const parsed = renameTenantSchema.safeParse({ name })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid name' }
  }

  return dispatch(slug, (actorId) => ({
    type: 'RenameTenant',
    actorId,
    name: parsed.data.name,
  }))
}

export async function archiveTenant(slug: string): Promise<ActionResult> {
  const result = await dispatch(slug, (actorId) => ({ type: 'ArchiveTenant', actorId }))
  if (result.ok) revalidatePath('/tenants')
  return result
}

export async function setLoungePublicityAction(
  slug: string,
  isPublic: boolean,
): Promise<ActionResult> {
  const result = await dispatch(slug, (actorId) => ({
    type: 'SetLoungePublicity',
    actorId,
    isPublic,
  }))
  if (result.ok) {
    revalidatePath(`/t/${slug}`, 'layout')
    revalidatePath(`/v/${slug}`)
  }
  return result
}

/**
 * Switch the lounge between free sparring ('battle') and admin-gated building
 * ('creative').
 *
 * No revalidatePath, same reason the lounge's own actions skip it: the caller
 * is standing inside the live WebGL canvas when they flip this, and the
 * layout re-render that `dispatch()` would otherwise trigger tears the scene
 * down. The scene applies the new mode to its own state once this resolves.
 */
export async function setLoungeMode(
  slug: string,
  mode: 'creative' | 'battle',
): Promise<ActionResult> {
  return dispatch(
    slug,
    (actorId) => ({ type: 'SetLoungeMode', actorId, mode }),
    { revalidateTenant: false },
  )
}

/**
 * Open or close this space's lounge chat.
 *
 * The second of the two gates in front of chat; the first is the `chat` feature
 * flag, and it is checked here rather than in the decider because a flag is not
 * state of the tenant stream. Refused rather than 404'd - unlike
 * `requireFeature`, which guards a whole page, this is a toggle inside a form
 * somebody is already looking at, and a not-found in response to flipping a
 * switch tells them nothing.
 *
 * Revalidates the layout, unlike `setLoungeMode` next door: this one is flipped
 * in Space Settings rather than from inside the canvas, so there is no scene to
 * tear down, and the lounge has to be re-rendered with the panel now present or
 * gone by the time somebody walks back into it.
 */
export async function setChatEnabled(
  slug: string,
  enabled: boolean,
): Promise<ActionResult> {
  const context = await requireTenant(slug)
  if (!context.features.chat) {
    return { ok: false, error: 'Chat is not available on this installation' }
  }

  const result = await dispatch(slug, (actorId) => ({
    type: 'SetChatEnabled',
    actorId,
    enabled,
  }))

  if (result.ok) revalidatePath(`/t/${slug}`, 'layout')
  return result
}

/**
 * Flip one of the host's day-to-day switches.
 *
 * No ceiling check here, and that is not an omission. The ceiling lives in
 * `event_spaces`, which the backoffice owns, and the database ANDs the two in
 * `event_guest_may_write()` - so a host who switches on something they were
 * never sold gets a switch that reads on and a guest who still cannot write.
 * Refusing here as well would mean the same rule enforced in two places, and
 * the copy in TypeScript is the one that would quietly fall out of date.
 *
 * What it *does* do is refuse silently-wrong input: an unknown capability name
 * would otherwise be written into the JSONB column and sit there matching
 * nothing forever.
 *
 * Revalidates the layout for the same reason `setChatEnabled` does - the
 * sidebar's contents depend on the answer, and a switch that needs a hard
 * refresh to take effect is one a host will press twice mid-event.
 */
export async function setSpaceCapability(
  slug: string,
  capability: string,
  enabled: boolean,
): Promise<ActionResult> {
  if (!isSpaceCapability(capability)) {
    return { ok: false, error: 'Unknown capability' }
  }

  const result = await dispatch(slug, (actorId) => ({
    type: 'SetSpaceCapability',
    actorId,
    capability,
    enabled,
  }))

  if (result.ok) revalidatePath(`/t/${slug}`, 'layout')
  return result
}

/**
 * Whether running costs anything, set from inside the room.
 *
 * The same command `setSpaceCapability` writes, and a separate action for one
 * reason: **it must not revalidate**. That one revalidates the layout, which is
 * right for a switch pressed on a settings page and catastrophic for one
 * pressed in a rail beside a running world - the layout re-renders, the scene
 * remounts, and the WebGL context everybody in the room is looking through is
 * torn down and rebuilt. The lounge's own actions have never revalidated for
 * exactly this reason; this is the same rule reaching a capability.
 *
 * What takes its place is the rail publishing the new value into a store the
 * scene reads, so the switch takes effect immediately without anything
 * remounting. The server's answer is what a later page load will agree with.
 */
export async function setStamina(slug: string, on: boolean): Promise<ActionResult> {
  return dispatch(slug, (actorId) => ({
    type: 'SetSpaceCapability',
    actorId,
    capability: 'stamina',
    enabled: on,
  }))
}

/**
 * Whether a bad connection is drawn as a glitch, set from inside the room.
 *
 * `setStamina`'s twin, and not revalidating for exactly its reason: this is a
 * switch in a rail beside a running world, and the world must not remount.
 * The rail publishes the new value into `glitch-store` instead.
 */
export async function setGlitch(slug: string, on: boolean): Promise<ActionResult> {
  return dispatch(slug, (actorId) => ({
    type: 'SetSpaceCapability',
    actorId,
    capability: 'glitch',
    enabled: on,
  }))
}

/**
 * Invite somebody, by username or by email address - the web's door to
 * `inviteFor` in `./invite.ts`, where the rules live so the phone keeps the
 * same ones. See that file for how the addressee is recorded.
 */
export async function inviteMember(
  slug: string,
  invitee: string,
  role: string,
): Promise<ActionResult> {
  const parsed = inviteMemberSchema.safeParse({ invitee, role })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid invitation' }
  }

  const result = await inviteFor(await requireTenant(slug), parsed.data.invitee, parsed.data.role)
  if (result.ok) revalidatePath(`/t/${slug}`, 'layout')
  return result
}

export async function revokeInvitation(
  slug: string,
  invitee: string,
): Promise<ActionResult> {
  const parsed = inviteeKeySchema.safeParse({ invitee })
  if (!parsed.success) return { ok: false, error: 'Invalid invitation' }

  return dispatch(slug, (actorId) => ({
    type: 'RevokeInvitation',
    actorId,
    invitee: parsed.data.invitee,
  }))
}

export async function changeMemberRole(
  slug: string,
  userId: string,
  role: string,
): Promise<ActionResult> {
  const parsed = changeRoleSchema.safeParse({ userId, role })
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid role' }
  }

  return dispatch(slug, (actorId) => ({
    type: 'ChangeMemberRole',
    actorId,
    userId: parsed.data.userId,
    role: parsed.data.role,
  }))
}

export async function removeMember(slug: string, userId: string): Promise<ActionResult> {
  const parsed = memberIdSchema.safeParse({ userId })
  if (!parsed.success) return { ok: false, error: 'Invalid member' }

  return dispatch(slug, (actorId) => ({
    type: 'RemoveMember',
    actorId,
    userId: parsed.data.userId,
  }))
}

export async function leaveTenant(slug: string): Promise<ActionResult> {
  const result = await dispatch(slug, (actorId) => ({ type: 'LeaveTenant', actorId }), {
    revalidateTenant: false,
  })
  if (!result.ok) return result

  revalidatePath('/tenants')
  redirect('/tenants')
}

/**
 * Accept an invitation.
 *
 * This is the one command run by somebody who is *not* a member yet, so it
 * cannot go through requireTenant. What lets it work is the invitation itself:
 * the RLS policies on `events` admit a pending invitee to the tenant stream
 * specifically so this command can load the history it decides against.
 */
export async function acceptInvitation(tenantSlug: string): Promise<ActionResult> {
  const { user, supabase } = await requireUser()

  const accepted = await acceptInvitationFor(supabase, user, tenantSlug)
  if (!accepted.ok) return accepted

  revalidatePath('/invitations')
  revalidatePath('/tenants')
  // Not straight to the task list any more. Joining is the one moment where
  // "which animal are you" is worth a question rather than a default - see the
  // welcome window, whose own exit is the task list this used to be.
  redirect(`/t/${tenantSlug}/welcome`)
}

export async function declineInvitation(tenantSlug: string): Promise<ActionResult> {
  const { user, supabase } = await requireUser()

  const declined = await declineInvitationFor(supabase, user, tenantSlug)
  if (!declined.ok) return declined

  revalidatePath('/invitations')
  return { ok: true }
}

