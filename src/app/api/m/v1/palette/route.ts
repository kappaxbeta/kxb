import { NextResponse } from 'next/server'
import type { PaletteResponse } from '@kxb/api'
import { worldDict } from '@/app/i18n/world'
import { DEFAULT_LOCALE, isLocale } from '@/domain/i18n/locale'
import { DEFAULT_MODEL, PALETTE_GROUPS, modelUrl, thumbnailUrl } from '@/domain/lounge/palette'
import { requireBearerUser } from '@/lib/mobile/auth'

/**
 * Every block a world can be built from, on the web picker's shelves.
 *
 * `GET /api/m/v1/palette?locale=de`
 *
 * The phone could place exactly one block - the default the world route
 * handed it - because the palette, its names and its pictures lived only in
 * the web's picker. This is that picker's data: the same three groups in the
 * same order (`PALETTE_GROUPS`), each block named by the web's own dictionary
 * in the asked-for language (prettified id when the dictionary has no word,
 * the web's `label`), with the model the page loads when it is first held and
 * the thumbnail the picker draws.
 *
 * Not scoped to a space: the palette is the same everywhere, and the edit
 * route checks every placement against it anyway. Cacheable, because it
 * changes with a deploy and with nothing else.
 */
export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const asked = new URL(request.url).searchParams.get('locale') ?? ''
  const words = worldDict(isLocale(asked) ? asked : DEFAULT_LOCALE).picker

  const body: PaletteResponse = {
    groups: PALETTE_GROUPS.map((group) => ({
      id: group.id,
      name: words.groups[group.id],
      blocks: group.models.map((id) => ({
        id,
        name: words.blocks[id] ?? prettify(id),
        file: modelUrl(id),
        thumb: thumbnailUrl(id),
      })),
    })),
    hold: DEFAULT_MODEL,
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'private, max-age=3600' } })
}

/** `dirt_with_grass` -> `Dirt with grass`, the web picker's fallback. */
function prettify(id: string): string {
  const plain = id.replace(/_/g, ' ')
  return plain.charAt(0).toUpperCase() + plain.slice(1)
}
