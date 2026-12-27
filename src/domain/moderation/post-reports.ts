import 'server-only'
import type { Client } from '@/es/store'
import { displayNameFrom, readUsernames } from '@/domain/profile/username-queries'

/**
 * The queue of reported pinwall notices, for `/ovaloffice/reports`.
 *
 * Its own file rather than another section of `queries.ts`, which already
 * carries worlds, messages and content - see AGENTS.md. The shape copies
 * `listMessageReports` on purpose: one queue an admin already knows how to
 * read, with the board's own differences.
 *
 * - **The words shown are the ones reported** (`board_post_reports.body`),
 *   with the notice's current text beside them only when it has changed. An
 *   author who softens a notice after a report should not soften the evidence.
 * - **Admin client**, because the queue reads across every space and must
 *   keep showing a notice after it was hidden or deleted.
 *
 * The reporter is never part of the view.
 */

export interface PostReportView {
  id: string
  postId: string
  reason: string
  status: 'open' | 'upheld' | 'dismissed'
  createdAt: string
  /** What the reporter saw. */
  reportedBody: string | null
  /** The notice as it stands now, when that differs; null if unchanged or gone. */
  currentBody: string | null
  /** The author deleted it themselves. */
  deleted: boolean
  authorName: string | null
  postedAt: string | null
  spaceName: string | null
  spaceSlug: string | null
  hidden: boolean
  hiddenReason: string | null
}

export async function listPostReports(
  admin: Client,
  status: 'open' | 'upheld' | 'dismissed' | 'all' = 'open',
  limit = 50,
): Promise<PostReportView[]> {
  let query = admin
    .from('board_post_reports')
    .select('id, post_id, tenant_id, reason, body, status, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (status !== 'all') query = query.eq('status', status)

  const { data, error } = await query
  if (error) throw new Error(`Failed to load post reports: ${error.message}`)

  const rows = data ?? []
  if (rows.length === 0) return []

  const postIds = [...new Set(rows.map((row) => row.post_id))]
  const spaceIds = [...new Set(rows.map((row) => row.tenant_id).filter((id): id is string => id !== null))]

  const [posts, takedowns, spaces] = await Promise.all([
    admin
      .from('board_posts_read_model')
      .select('id, body, deleted, created_by, created_at')
      .in('id', postIds),
    admin.from('hidden_board_posts').select('post_id, reason').in('post_id', postIds),
    spaceIds.length > 0
      ? admin.from('tenants_read_model').select('id, name, slug').in('id', spaceIds)
      : Promise.resolve({ data: [] as { id: string; name: string; slug: string }[] }),
  ])

  const postRows = posts.data ?? []
  const authorIds = [...new Set(postRows.map((row) => row.created_by).filter((id): id is string => id !== null))]
  const names = await readUsernames(admin, authorIds)

  const postById = new Map(postRows.map((row) => [row.id, row]))
  const spaceById = new Map((spaces.data ?? []).map((row) => [row.id, row]))
  const hiddenBy = new Map((takedowns.data ?? []).map((row) => [row.post_id, row.reason]))

  return rows.map((row) => {
    const post = postById.get(row.post_id)
    const space = row.tenant_id ? spaceById.get(row.tenant_id) : undefined
    const current = post && !post.deleted ? post.body : null
    return {
      id: row.id,
      postId: row.post_id,
      reason: row.reason,
      status: row.status === 'upheld' || row.status === 'dismissed' ? row.status : 'open',
      createdAt: row.created_at,
      reportedBody: row.body,
      currentBody: current !== null && current !== row.body ? current : null,
      deleted: post?.deleted === true,
      authorName: post?.created_by ? displayNameFrom(names, post.created_by) : null,
      postedAt: post?.created_at ?? null,
      spaceName: space?.name ?? null,
      spaceSlug: space?.slug ?? null,
      hidden: hiddenBy.has(row.post_id),
      hiddenReason: hiddenBy.get(row.post_id) ?? null,
    }
  })
}
