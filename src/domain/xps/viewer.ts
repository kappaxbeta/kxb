import 'server-only'
import { listMyTenants } from '@/domain/tenants/queries'
import type { Client } from '@/es/store'

/**
 * Which doors on the store are open to whoever is looking at it.
 *
 * The catalogue is public and draws the same for everybody except in one place:
 * where the control that says "make one" points. With a space, it names the
 * space; without one, it explains what an XP is.
 */

export interface XpViewer {
  /**
   * Can this person open the creator *right now*.
   *
   * Backoffice only, which is `src/app/xp/gate.ts`'s answer and not this file's
   * to change. It is here because the store has a create door and there is
   * exactly one editor behind it today: until `docs/xp/backend.md` B3 builds the
   * tenant one, "make an XP" is a thing three people can do. A door that leads
   * somewhere for an operator and to a pitch for everybody else is honest; a
   * door that 404s for the people we are selling to is not.
   */
  operator: boolean
  /** A space of theirs to build it in, or null. */
  buildIn: { slug: string; name: string } | null
}

export const NOBODY: XpViewer = { operator: false, buildIn: null }

/**
 * Read the viewer's standing in one round trip past the membership list.
 *
 * Signed out is the common case on this page and it costs nothing: no user, no
 * queries, and the caller gets the same shape it would have got anyway.
 */
export async function readXpViewer(
  supabase: Client,
  userId: string | null,
): Promise<XpViewer> {
  if (!userId) return NOBODY

  // Both at once: neither answer depends on the other, and this page is already
  // reading a directory and a table before it can draw anything.
  const [tenants, admin] = await Promise.all([
    listMyTenants(supabase, userId).then((all) => all.filter((tenant) => !tenant.archived)),
    supabase.rpc('is_backoffice_admin').then(({ data }) => data === true),
  ])

  const buildIn = tenants[0]
  return {
    operator: admin,
    buildIn: buildIn ? { slug: buildIn.slug, name: buildIn.name } : null,
  }
}
