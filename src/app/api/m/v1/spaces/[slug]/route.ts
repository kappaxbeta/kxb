import { NextResponse } from 'next/server'
import { spaceSettingsSchema, type SpaceResponse } from '@kxb/api'
import { setCapabilityFor } from '@/domain/tenants/capability'
import { renameTenantSchema } from '@/domain/tenants/commands'
import { runTenantCommand } from '@/domain/tenants/run-command'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import {
  battleOpen,
  canWrite,
  chatOpen,
  hasRole,
  isGuest,
  projectsOpen,
  thingiverseOpen,
  thingiversePageOpen,
  writeBlockedReason,
  xpOpen,
} from '@/lib/tenant'

/**
 * One space, resolved for whoever is asking.
 *
 * Everything on this response is a *decision*, not an input to one. Whether
 * chat exists here is two switches resolved by `chatOpen`; whether this account
 * may post is `canWrite` plus the sentence `writeBlockedReason` writes for a
 * person to read. The phone renders those; it never recomputes them.
 *
 * That is the rule this whole API is built on and the reason it is worth having
 * rather than pointing the app at PostgREST: a native client is a build from
 * March that cannot be corrected, so every gate it draws has to have been
 * decided by a server that can be.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug)
  if (!door.ok) return door.response

  const { tenant, event } = door.context

  const body: SpaceResponse = {
    space: {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      archived: tenant.archived,
      role: tenant.role,
      tier: tenant.tier,
      chat: chatOpen(door.context),
      canWrite: canWrite(door.context),
      writeBlockedReason: writeBlockedReason(door.context),
      lounge: tenant.loungeMode,
      // The optional doors. Resolved here rather than guessed on the phone,
      // and resolved to false for a guest because every one of these routes
      // refuses guests - a row that opens a refusal is worse than no row, the
      // same reasoning the rooms "open one" button follows.
      studio: door.context.features.scenes && !isGuest(door.context),
      homestead: door.context.features.cafe && !isGuest(door.context),
      things: thingiverseOpen(door.context) && !isGuest(door.context),
      // The same workbench as a page, for the app's menu.
      thingiversePage: thingiversePageOpen(door.context) && !isGuest(door.context),
      // The same pair `requireFeature(context, 'worlds')` and `requireProjects`
      // gate the web page on - see `src/app/t/[slug]/browse/page.tsx`.
      browse: door.context.features.worlds && projectsOpen(door.context) && !isGuest(door.context),
      // The magazine and the store, on the app's Arcade screen. A guest may read
      // them (the summon wizard does) and has nothing to move there.
      arcade: xpOpen(door.context) && !isGuest(door.context),
      // The battle lobby, opened in the app as the web page itself - the same
      // gate the page uses (`battleOpen`: our flag and the space's switch).
      battle: battleOpen(door.context) && !isGuest(door.context),
      glitch: tenant.capabilities.glitch ?? false,
      memberInvites: tenant.capabilities.member_invites === true,
      // The rule `createGuestLinkFor` applies, asked here so the phone draws
      // the Invite tab only where minting would go through.
      canInvite:
        hasRole(door.context, ['owner', 'admin']) ||
        (tenant.capabilities.member_invites === true && hasRole(door.context, ['member'])),
      event: event
        ? {
            headline: event.headline,
            opensAt: event.opensAt,
            closesAt: event.closesAt,
          }
        : null,
    },
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Change the space's own switches or its name from the phone's settings - the
 * glitch room option from the room settings, the name from the space's own.
 * `setCapabilityFor` sends the web rail's own command and `RenameTenant` the
 * web's rename, and the decider refuses anybody who does not run the space.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }
  const parsed = spaceSettingsSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a setting.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  if (parsed.data.name !== undefined) {
    // The domain's own rule for a name, not the wire's looser one.
    const named = renameTenantSchema.safeParse({ name: parsed.data.name })
    if (!named.success) {
      return apiError('invalid', 400, named.error.issues[0]?.message ?? 'That is not a name.')
    }
    const { name } = named.data
    const renamed = await runTenantCommand(door.context, (actorId) => ({ type: 'RenameTenant', actorId, name }))
    if (!renamed.ok) return apiError('blocked', 403, renamed.error)
  }

  if (parsed.data.glitch !== undefined) {
    const result = await setCapabilityFor(door.context, 'glitch', parsed.data.glitch)
    if (!result.ok) return apiError('blocked', 403, result.error)
  }

  if (parsed.data.memberInvites !== undefined) {
    const result = await setCapabilityFor(door.context, 'member_invites', parsed.data.memberInvites)
    if (!result.ok) return apiError('blocked', 403, result.error)
  }

  return NextResponse.json({ ok: true })
}
