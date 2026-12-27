import { NextResponse } from 'next/server'
import type { PagesResponse } from '@kxb/api'
import { listPages } from '@/domain/pages/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * The space's pages, as a list of titles.
 *
 * Deliberately without the documents. A page's `doc` is a whole ProseMirror
 * tree and a space can have dozens; sending them all so that a list can draw
 * its titles would be several hundred kilobytes to render a menu. One more
 * request when somebody opens one is the right trade on a phone, and it is the
 * same shape the web's sidebar uses.
 *
 * `parentId` and `position` come along because the list is a tree and the order
 * is somebody's decision - a phone that sorted alphabetically would be showing
 * a different document to the one on the laptop.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, features } = door.context
  if (!features.pages) return apiError('notFound', 404, 'No such space.')

  const pages = await listPages(supabase, tenant.id)

  const body: PagesResponse = {
    pages: pages.map((page) => ({
      id: page.id,
      title: page.title,
      parentId: page.parentId,
      position: page.position,
      updatedAt: page.updatedAt,
    })),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
