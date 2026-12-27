import 'server-only'
import { NextResponse } from 'next/server'
import type { BrowseResponse, MagazineRow, ProjectRow } from '@kxb/api'
import { readShelf, type ShelfRow } from '@/domain/magazine/shelf'
import { listOwnedXps, listSpaceXps, type XpProjectRow } from '@/domain/xps/queries'
import { xpsProjection } from '@/domain/xps/projection'
import { runProjection } from '@/es/projection'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'
import { projectsOpen, xpOpen } from '@/lib/tenant'

/**
 * The workbench, from a phone: the magazine, the store, and an account's
 * projects.
 *
 * Names, not the playable documents the web page resolves each row against -
 * see `packages/api/src/contract/browse.ts`. Gated exactly as
 * `src/app/t/[slug]/browse/page.tsx` gates itself, because this is that page's
 * data with the browser-only half (playing, editing, shelving) left off.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const context = door.context
  if (!context.features.worlds || !projectsOpen(context)) {
    return apiError('notFound', 404, 'No such space.')
  }

  const { supabase, tenant, user } = context

  // A no-op when the read model is already current - the same line the web
  // page runs before any of the three reads below.
  await runProjection(supabase, xpsProjection, tenant.id)

  const [shelf, projects, owned] = await Promise.all([
    readShelf(supabase, tenant.id, xpOpen(context)),
    listSpaceXps(supabase, tenant.id),
    listOwnedXps(supabase, user.id),
  ])

  // Only the ones that are somewhere else - a project of yours in this space
  // is already in `projects`, and listing it twice would read as two projects
  // rather than one seen from two shelves.
  const elsewhere = owned.filter((project) => project.tenantId !== tenant.id)

  const toMagazineRow = (row: ShelfRow): MagazineRow => ({
    ref: row.ref,
    name: row.name,
    blurb: row.blurb,
  })

  const toProjectRow = (row: XpProjectRow): ProjectRow => ({
    id: row.id,
    name: row.name,
    blurb: row.blurb,
    state: row.state,
    updatedAt: row.updatedAt,
  })

  const body: BrowseResponse = {
    inMagazine: shelf.inMagazine.map(toMagazineRow),
    catalogue: shelf.catalogue.map(toMagazineRow),
    projects: projects.map(toProjectRow),
    elsewhere: elsewhere.map(toProjectRow),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
