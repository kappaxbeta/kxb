import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { newTaskSchema, type TasksResponse } from '@kxb/api'
import { dispatchTask } from '@/domain/tasks/dispatch'
import { listTasks } from '@/domain/tasks/queries'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * The space's tasks, read and added to.
 *
 * The one surface in this app that is a plain workspace tool rather than a view
 * of a room, and the one where a phone is obviously better than a laptop: a
 * list you tick things off while standing somewhere else.
 *
 * Guests are refused outright - `{ guests: false }` - because tasks are the
 * workspace, and the guest gate in `resolveTenant` draws that line for every
 * surface at once. The feature flag is asked here rather than through
 * `requireFeature`, which answers with `notFound()`: right in front of a page,
 * wrong inside a route handler, and the phone needs the status code.
 */

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, features } = door.context
  if (!features.tasks) return apiError('notFound', 404, 'No such space.')

  const tasks = await listTasks(supabase, tenant.id)

  const body: TasksResponse = {
    tasks: tasks.map((task) => ({
      id: task.id,
      title: task.title,
      completed: task.completed,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    })),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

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

  const parsed = newTaskSchema.safeParse(payload)
  if (!parsed.success) {
    return apiError('invalid', 400, parsed.error.issues[0]?.message ?? 'Give it a title.')
  }

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response
  if (!door.context.features.tasks) return apiError('notFound', 404, 'No such space.')

  /**
   * The id is minted here, never sent by the client.
   *
   * It is the stream id, so it has to be known before the write - which is the
   * same reason the web mints it in `createTask` rather than letting the
   * database choose. The phone's optimistic row carries a throwaway id until
   * this answer replaces it.
   */
  const id = randomUUID()

  const result = await dispatchTask(door.context, id, {
    type: 'CreateTask',
    title: parsed.data.title,
  })

  if (!result.ok) return apiError('blocked', 403, result.error)

  return NextResponse.json(
    { id },
    { status: 201, headers: { 'cache-control': 'no-store' } },
  )
}
