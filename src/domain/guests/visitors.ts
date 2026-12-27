import 'server-only'
import type { VisitorsResponse } from '@kxb/api'
import { DOORKEEPERS, guestLinkUrl } from '@/domain/guests/application'
import { listBansFor } from '@/domain/guests/hosting'
import { listGuestLinks, listGuests, listKnocks } from '@/domain/guests/queries'
import { env } from '@/lib/env'
import { createAdminClient } from '@/lib/supabase/admin'
import { hasRole, type TenantContext } from '@/lib/tenant'

/**
 * The whole door, as one answer: for the phone's Visitors screen.
 *
 * The web assembles the same picture in the layout for its rail - links and
 * guests for an owner or admin, knocks for anybody who may answer one - and
 * this is that assembly for a caller who asks once and draws it all. The lines
 * are the web's: `owner`/`admin` manage, `DOORKEEPERS` answer, a guest sees
 * nothing (and never gets here - the route refuses guests at the door).
 *
 * The links are read through the service role, because `guest_links` has no
 * read policy for anybody but an admin. The role check above each read is the
 * gate, exactly as in `hosting.ts`.
 */
export async function readVisitorsFor(context: TenantContext): Promise<VisitorsResponse> {
  const { tenant } = context
  const admin = createAdminClient()

  const canManage = hasRole(context, ['owner', 'admin'])
  const canAnswer = hasRole(context, DOORKEEPERS)

  const [links, guests, knocks, bans] = await Promise.all([
    canManage ? listGuestLinks(admin, tenant.id, tenant.slug) : [],
    canManage ? listGuests(admin, tenant.id) : [],
    canAnswer ? listKnocks(admin, tenant.id) : [],
    canManage ? listBansFor(context) : [],
  ])

  const origin = env.appUrl()

  return {
    canManage,
    links: links.map((link) => ({
      id: link.id,
      url: guestLinkUrl(origin, link.token),
      code: link.code,
      label: link.label,
      landing: { kind: link.landing.kind, name: link.landing.name ?? null },
      maxUses: link.maxUses,
      uses: link.uses,
      expiresAt: link.expiresAt,
      revokedAt: link.revokedAt,
      createdAt: link.createdAt,
      requiresKnock: link.requiresKnock,
      liveGuests: link.liveGuests,
    })),
    guests,
    knocks,
    bans,
  }
}
