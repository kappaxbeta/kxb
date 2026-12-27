import { NextResponse } from 'next/server'
import type { StudioTemplatesResponse } from '@kxb/api'
import { TEMPLATES } from '@/domain/studio/templates'
import { requireStudioReader } from '@/lib/mobile/studio-door'

/**
 * The worked examples a new scene can start from.
 *
 * The same ten the web's chooser folds away under "start from", in the same
 * order, because they are the same list - `TEMPLATES` - and not a phone's
 * selection of it. Names and counts only: the shot is built on the server when
 * somebody actually starts from one, by `POST ../scenes`.
 *
 * English, as the rest of the phone is. The web translates these through its
 * workspace dictionary; the day the app speaks more than one language, the
 * dictionary is the thing to send, not a second copy of the names.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireStudioReader(request, slug)
  if (!door.ok) return door.response

  const body: StudioTemplatesResponse = {
    templates: TEMPLATES.map((template) => ({
      id: template.id,
      name: template.name,
      teaches: template.teaches,
      seconds: Math.round(template.shot.duration * 100) / 100,
      castSize: template.shot.cast.length,
    })),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
