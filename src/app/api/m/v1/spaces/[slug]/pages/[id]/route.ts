import { NextResponse } from 'next/server'
import type { PageResponse } from '@kxb/api'
import { getPage } from '@/domain/pages/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * One page, with its document.
 *
 * The document goes over the wire exactly as the editor stored it - a TipTap
 * node tree - rather than as HTML or as flattened text. Two reasons, and the
 * second is the one that decided it:
 *
 *   - The renderer is the thing that knows what it can draw. A phone drawing a
 *     subset of the node types is a phone that degrades gracefully; a server
 *     guessing which subset would have to be told about every client.
 *   - HTML on this side would mean a sanitiser on this side, and a sanitiser is
 *     a thing you get wrong once. A tree of nodes is data; the reader draws
 *     what it recognises and skips what it does not.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, features } = door.context
  if (!features.pages) return apiError('notFound', 404, 'No such space.')

  const page = await getPage(supabase, tenant.id, id)

  // Missing and not-yours are the same answer, which is the line the whole API
  // draws: a 404 confirms nothing about what exists.
  if (!page) return apiError('notFound', 404, 'No such page.')

  const body: PageResponse = {
    page: {
      id: page.id,
      title: page.title,
      parentId: page.parentId,
      position: page.position,
      updatedAt: page.updatedAt,
      doc: page.doc,
    },
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
