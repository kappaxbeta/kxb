import { NextResponse } from 'next/server'
import { type CommunityWorldsResponse, newWorldSchema } from '@kxb/api'
import { createWorldFor } from '@/domain/battlefields/dispatch'
import { listPublicWorlds } from '@/domain/worlds/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * Make a new world of this space's own - empty, or laid from a catalogue
 * ground - for the phone's world tool.
 *
 * `createWorldFor` is the rule: owner or admin, a fresh id every time, the
 * ground laid straight in. The world is one of the space's battlefields, so
 * the battle wizard lists it under "yours" and the world screen opens it to
 * build on. Members only - a guest has no space to make anything in.
 */
export async function POST(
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

  const parsed = newWorldSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'Give the world a name.')

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.battle) return apiError('notFound', 404, 'This space has no battles.')

  const result = await createWorldFor(door.context, parsed.data.name, parsed.data.groundId)
  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json({ worldId: result.worldId }, { status: 201 })
}

/**
 * The community's worlds, for the phone's Worlds tab: what the web's lobby
 * searches (`findCatalogueWorlds`) - published, most used first, twelve at
 * most, `q` matched against the name. Loading one is `POST .../world/:id`
 * with `{ community }`. Needs the space's `worlds` and `battle` features, as
 * adding one does.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.worlds || !door.context.features.battle) {
    return apiError('notFound', 404, 'This space cannot take worlds from the community.')
  }

  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 80)
  const found = await listPublicWorlds(door.context.supabase, { q, sort: 'used', limit: 12 })

  const body: CommunityWorldsResponse = {
    worlds: found.map((world) => ({
      id: world.id,
      name: world.name,
      spaceName: world.spaceName ?? null,
      blocks: world.blocks,
      reportable: true,
    })),
  }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
