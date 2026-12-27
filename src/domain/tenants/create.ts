import 'server-only'
import { randomUUID } from 'node:crypto'
import type { User } from '@supabase/supabase-js'
import { bucksIn } from '@/domain/billing/bucks'
import { readNextSpace } from '@/domain/billing/spaces'
import { tenantDecider } from '@/domain/tenants/aggregate'
import { createTenantSchema } from '@/domain/tenants/commands'
import { executeCommand } from '@/es/command'
import { ConcurrencyError, DomainError } from '@/es/errors'
import type { Client } from '@/es/store'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Making a space, from either front door.
 *
 * All of `createTenant` except the two lines that are about being a browser -
 * the cache revalidation and the redirect into the new space. Everything that
 * decides *whether* a space may exist is here: the visitor-pass refusal, what
 * it costs, the slug claim that has to happen before the events, and giving
 * both the slug and the bucks back if the command then fails.
 *
 * It moved when the phone learned to make one. There is exactly one copy of
 * this reasoning and it would not have survived two: the ordering between the
 * claim, the payment and the log is subtle, and the anonymous refusal is a
 * product decision rather than a validation.
 *
 * Not a `'use server'` file: it takes a client and a verified user, and a
 * client the caller can pass is not a thing a browser may name.
 */

export type CreateResult =
  | { ok: true; slug: string }
  | {
      ok: false
      error: string
      /** Set when the only thing missing is a yes to this many bucks. */
      price?: number
    }

/** Postgres unique violation - the slug was claimed while we were deciding. */
const UNIQUE_VIOLATION = '23505'

function toResult(error: unknown): CreateResult {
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
 * The caller is the owner, and the caller is the session.
 *
 * `user` comes off a verified session in both callers - `requireUser()` on the
 * web, `auth.getUser(token)` on the phone - and nothing in the arguments names
 * an account. A parameter through which somebody could create a space owned by
 * another person would be the whole authorization system, undone.
 */
export async function makeSpace(
  supabase: Client,
  user: User,
  input: {
    name: string
    slug: string
    /**
     * The price the person was shown and pressed a button under, in bucks.
     *
     * Absent means they were shown none, and then nothing is ever taken: a
     * caller that cannot print a price gets a refusal naming it instead, with
     * `price` on it - see `quote.ts` for how the phone then says yes.
     */
    bucks?: number | undefined
  },
): Promise<CreateResult> {
  const parsed = createTenantSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid space' }
  }

  /**
   * A visitor pass cannot own a space.
   *
   * `/tenants` and `/onboarding` both redirect an anonymous session away
   * already, so this was reachable only by posting to the action directly - and
   * a Server Action is a public endpoint, so "the page redirects" is not a
   * gate. It *was* refused, but by accident: an anonymous user has no address,
   * so they fell into the check below and were told their account has no email.
   * True, unhelpful, and it describes a missing field rather than the actual
   * rule.
   *
   * The rule is worth stating plainly because the consequence is not obvious.
   * An anonymous session is a browser, not a person: it lives in one set of
   * cookies and there is no way to sign back into it. A space owned by one is a
   * space that becomes unreachable - along with anything anybody else put in it
   * - the moment that browser clears its storage. Refusing is kinder than the
   * alternative, which is somebody losing a room they invited friends into.
   */
  if (user.is_anonymous) {
    return {
      ok: false,
      error:
        'You are here on a visitor pass, which cannot own a space — there would be no way to sign back into it. Make an account first and the space will be waiting.',
    }
  }

  if (!user.email) {
    return { ok: false, error: 'Your account has no email address' }
  }

  const next = await readNextSpace(supabase, user.id)

  if (next.kind === 'closed') {
    return { ok: false, error: 'An account can own one space, and you have yours.' }
  }
  if (next.kind === 'costs' && next.held < next.bucks) {
    return {
      ok: false,
      error: `You have your free space. Another one costs ${bucksIn('en', next.bucks)}, and you have ${next.held}.`,
    }
  }
  if (next.kind === 'costs' && input.bucks !== next.bucks) {
    return {
      ok: false,
      error: `You have your free space. Another one costs ${bucksIn('en', next.bucks)}.`,
      price: next.bucks,
    }
  }

  const tenantId = randomUUID()

  const { error: claimError } = await supabase.from('tenant_slugs').insert({
    slug: parsed.data.slug,
    tenant_id: tenantId,
    claimed_by: user.id,
  })

  if (claimError) {
    if (claimError.code === UNIQUE_VIOLATION) {
      return { ok: false, error: `The URL "${parsed.data.slug}" is already taken` }
    }
    return { ok: false, error: `Could not reserve that URL: ${claimError.message}` }
  }

  // After the URL, so a taken one costs nothing; before the events, so a space
  // never exists that was not paid for.
  if (next.kind === 'costs') {
    const refusal = await payForSpace(user.id, tenantId, next.bucks)
    if (refusal) {
      await releaseSlug(supabase, parsed.data.slug)
      return { ok: false, error: refusal }
    }
  }

  try {
    await executeCommand({
      supabase,
      decider: tenantDecider,
      tenantId,
      streamId: tenantId,
      command: {
        type: 'CreateTenant',
        actorId: user.id,
        name: parsed.data.name,
        slug: parsed.data.slug,
      },
      metadata: { actorId: user.id },
    })
  } catch (error) {
    if (next.kind === 'costs') await refundSpace(user.id, tenantId)
    await releaseSlug(supabase, parsed.data.slug)
    return toResult(error)
  }

  // Guarded, and it has to be. The events are committed and the membership
  // trigger has already run, so the space is real and the caller is its owner -
  // but a throw here would escape the action as a generic error, and by then
  // the slug can no longer be released (`tenant_slugs_delete_unused` allows a
  // delete only while the tenant has no events). Retrying the form would say
  // "that URL is already taken" about a space the person owns and cannot see:
  // /tenants drops memberships with no projected row, and nothing on that page
  // runs this projection.
  //
  // So: succeed, and send them in. `loadTenant` re-projects on a read miss, so
  // arriving at the space is itself the repair.
  return { ok: true, slug: parsed.data.slug }
}

/** Best-effort cleanup of a claim whose TenantCreated never landed. */
async function releaseSlug(supabase: Client, slug: string): Promise<void> {
  // The delete policy only permits this while the tenant has no events, so a
  // partially-created workspace keeps its URL rather than being half-freed.
  await supabase.from('tenant_slugs').delete().eq('slug', slug)
}

/** Take the bucks. A sentence when they could not be taken, null when they were. */
async function payForSpace(
  userId: string,
  tenantId: string,
  bucks: number,
): Promise<string | null> {
  const { data, error } = await createAdminClient().rpc('buy_space', {
    p_user_id: userId,
    p_tenant_id: tenantId,
    p_bucks: bucks,
  })

  if (error) return 'Your bucks could not be spent just now. Nothing was taken — please try again.'

  switch (data) {
    case 'ok':
      return null
    case 'short':
      return 'You do not have enough bucks for another space.'
    default:
      // `closed` and `changed`: the backoffice moved it while the form was open.
      return 'The price of a space just changed. Reload the page to see it.'
  }
}

/** The bucks back, unless the space turned out to exist after all. */
async function refundSpace(userId: string, tenantId: string): Promise<void> {
  const { error } = await createAdminClient().rpc('refund_space', {
    p_user_id: userId,
    p_tenant_id: tenantId,
  })
  if (error) console.error(`[spaces] refund for ${userId} (${tenantId}) failed: ${error.message}`)
}
