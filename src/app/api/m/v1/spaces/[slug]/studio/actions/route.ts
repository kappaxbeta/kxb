import { NextResponse } from 'next/server'
import type { ActionField, ActionKindView, StudioActionsResponse } from '@kxb/api'
import {
  ACTION_KINDS,
  ACTION_META,
  MAX_DURATION,
  MAX_LINE,
  jumpLength,
  newAction,
  type ActionKind,
} from '@/domain/studio/action'
import { requireStudioReader } from '@/lib/mobile/studio-door'

/**
 * The studio's verbs, described for a phone to draw forms from.
 *
 * Built from `ACTION_KINDS` and `ACTION_META` - the list and the labels the web
 * studio's own timeline uses - and `newAction`, which is what the web's "add"
 * button calls. The ranges are `parseAction`'s, so a form cannot offer a value
 * the parser would clamp away. The sentences under each form are the web
 * inspector's, said the same way.
 *
 * Nothing here is per-space, but it is behind the studio's door all the same:
 * a description of a feature is part of the feature.
 */

const startsAt: ActionField = {
  type: 'number',
  key: 't',
  label: 'Starts at',
  min: 0,
  max: MAX_DURATION,
  step: 0.01,
  unit: 's',
}

const lasts: ActionField = {
  type: 'number',
  key: 'duration',
  label: 'Lasts',
  min: 0.05,
  max: MAX_DURATION,
  step: 0.01,
  unit: 's',
}

const MIMED =
  'The pack has no clip for this - it is mimed with the body, so point them the right way first with a turn.'

function fieldsOf(kind: ActionKind): ActionField[] {
  const timing = ACTION_META[kind].resizable ? [startsAt, lasts] : [startsAt]
  switch (kind) {
    case 'move':
      return [...timing, { type: 'place', label: 'Walks to', min: -40, max: 40 }]
    case 'turn':
      return [
        ...timing,
        { type: 'number', key: 'rotation', label: 'To face', min: -180, max: 180, step: 0.6, unit: '°' },
      ]
    case 'jump':
      return [
        ...timing,
        {
          type: 'toggle',
          key: 'air',
          label: 'Double jump',
          lengths: { off: jumpLength(false), on: jumpLength(true) },
        },
      ]
    case 'sit':
      return [...timing, { type: 'toggle', key: 'chair', label: 'On a chair' }]
    case 'talk':
      return [...timing, { type: 'text', key: 'text', label: 'Says', maxLength: MAX_LINE }]
    case 'emote':
      return [...timing, { type: 'emote', key: 'emote', label: 'Face' }]
    default:
      return timing
  }
}

function hintOf(kind: ActionKind): string | null {
  switch (kind) {
    case 'move':
      return 'The clip picks itself from the speed - shorten this and they run.'
    case 'kick':
    case 'hit':
    case 'shake':
      return MIMED
    case 'pose':
      return "Plays the clip saved on this actor in the web's animator. A clip shorter than the beat loops to fill it."
    case 'hide':
      return 'Not drawn at all, for as long as the beat runs.'
    case 'sit':
      return 'Sits down at the start and gets up at the end - XP bodies only; an animal has no clip for this and stays standing. On a chair, put a chair prop under them.'
    default:
      return null
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireStudioReader(request, slug)
  if (!door.ok) return door.response

  const kinds: ActionKindView[] = ACTION_KINDS.map((kind) => ({
    kind,
    label: ACTION_META[kind].label,
    resizable: ACTION_META[kind].resizable,
    hint: hintOf(kind),
    fields: fieldsOf(kind),
    template: { ...newAction(kind, 0, { x: 0, z: 0, rotation: 0 }) },
  }))

  const body: StudioActionsResponse = { kinds, maxDuration: MAX_DURATION }
  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
