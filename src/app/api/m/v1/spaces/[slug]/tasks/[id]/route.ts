import { NextResponse } from 'next/server'
import { editTaskSchema } from '@kxb/api'
import { taskIdSchema } from '@/domain/tasks/commands'
import { dispatchTask } from '@/domain/tasks/dispatch'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * One task: renamed, ticked, or thrown away.
 *
 * PATCH takes either field and sends *one* command per call, which is not a
 * limitation being worked around - `RenameTask` and `CompleteTask` are two
 * things that happened, and folding them into one event because a client
 * happened to send both would be writing a lie into a log that is meant to be
 * read back. A phone that wants both does two calls.
 */

async function open(request: Request, slug: string, id: string) {
  const parsedId = taskIdSchema.safeParse({ id })
  if (!parsedId.success) return { ok: false as const, response: apiError('invalid', 400, 'No such task.') }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door

  if (!door.context.features.tasks) {
    return { ok: false as const, response: apiError('notFound', 404, 'No such space.') }
  }

  return { ok: true as const, context: door.context, id: parsedId.data.id }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = editTaskSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Nothing to change.')
  }

  const door = await open(request, slug, id)
  if (!door.ok) return door.response

  // The title first, so that a client sending both ends up with the rename in
  // the log before the tick - which is the order the two things happened in.
  if (parsed.data.title !== undefined) {
    const renamed = await dispatchTask(door.context, door.id, {
      type: 'RenameTask',
      title: parsed.data.title,
    })
    if (!renamed.ok) return apiError('blocked', 403, renamed.error)
  }

  if (parsed.data.completed !== undefined) {
    const ticked = await dispatchTask(door.context, door.id, {
      type: parsed.data.completed ? 'CompleteTask' : 'ReopenTask',
    })
    if (!ticked.ok) return apiError('blocked', 403, ticked.error)
  }

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  const door = await open(request, slug, id)
  if (!door.ok) return door.response

  // A soft delete: the projection stops listing it and the log keeps every
  // event it ever had. Nothing here removes anything.
  const result = await dispatchTask(door.context, door.id, { type: 'DeleteTask' })
  if (!result.ok) return apiError('blocked', 403, result.error)

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
