'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { dismissPostReport, hideBoardPost, unhideBoardPost } from '@/domain/moderation/post-report-actions'
import type { PostReportView } from '@/domain/moderation/post-reports'
import { ErrorNote } from '@/app/components/error-note'
import { Pager, TableToolbar, useTableView } from '@/app/ovaloffice/_table/table-view'

/**
 * Reported pinwall posts.
 *
 * The message queue's layout, because a notice is judged the same way a chat
 * line is: the words are the evidence, so they are printed. Two things are
 * the board's own. The words shown are the ones that were *reported*; if the
 * author has since edited the notice, the current text is shown under them,
 * and if they deleted it that is said. And a picture or a drawing on the
 * notice is not copied into the report - "open the space" is the way to see
 * one that is still up.
 *
 * The reporter is never shown, here as in every queue.
 */

const BUTTON =
  'rounded-lg border border-border px-3 py-1.5 text-xs transition hover:bg-secondary disabled:opacity-50'

export function PostQueue({ reports }: { reports: PostReportView[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const view = useTableView(
    reports,
    (report) =>
      `${report.reportedBody ?? ''} ${report.currentBody ?? ''} ${report.reason} ${report.authorName ?? ''} ${report.spaceName ?? ''} ${report.spaceSlug ?? ''}`,
  )

  function act(run: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null)
    startTransition(async () => {
      const result = await run()
      if (!result.ok) setError(result.error ?? 'That did not work')
      else router.refresh()
    })
  }

  if (reports.length === 0) {
    return <p className="text-sm text-muted-foreground">No reported posts.</p>
  }

  return (
    <div className="space-y-4">
      <ErrorNote>{error}</ErrorNote>

      <TableToolbar view={view} placeholder="Search by post, author or space…" unit="reports" />

      <ul className="space-y-3">
        {view.pageRows.map((report) => (
          <li key={report.id} className="rounded-xl border border-border bg-secondary/40 p-4">
            <div className="min-w-0">
              <p className="font-medium">
                {report.authorName ?? 'someone'}
                {report.hidden && (
                  <span className="ml-2 rounded bg-red-500/20 px-2 py-0.5 text-xs text-red-300">hidden</span>
                )}
                {report.deleted && (
                  <span className="ml-2 rounded bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                    deleted by its author
                  </span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {report.spaceSlug ? (
                  <a href={`/t/${report.spaceSlug}`} target="_blank" rel="noreferrer" className="underline">
                    {report.spaceName ?? report.spaceSlug}
                  </a>
                ) : (
                  'unknown space'
                )}
                {report.postedAt && ` · posted ${new Date(report.postedAt).toLocaleString()}`}
                {` · reported ${new Date(report.createdAt).toLocaleString()}`}
              </p>
            </div>

            <blockquote className="mt-3 whitespace-pre-wrap break-words rounded-lg border-l-2 border-border bg-card px-3 py-2 text-sm">
              {report.reportedBody || <em className="text-muted-foreground">No words - a picture or a drawing.</em>}
            </blockquote>

            {report.currentBody !== null && (
              <div className="mt-2">
                <p className="text-xs text-muted-foreground">Edited since - it now reads:</p>
                <blockquote className="mt-1 whitespace-pre-wrap break-words rounded-lg border-l-2 border-border bg-card px-3 py-2 text-sm">
                  {report.currentBody}
                </blockquote>
              </div>
            )}

            <p className="mt-2 text-sm text-muted-foreground">Reported: “{report.reason}”</p>

            {report.hidden && report.hiddenReason && (
              <p className="mt-1 text-xs text-muted-foreground">Hidden: {report.hiddenReason}</p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {report.hidden ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => act(() => unhideBoardPost(report.postId))}
                  className={BUTTON}
                >
                  Put it back
                </button>
              ) : (
                <button
                  type="button"
                  disabled={pending || report.deleted}
                  onClick={() => {
                    const reason = prompt('Why is this post being hidden?')
                    if (!reason) return
                    act(() => hideBoardPost(report.postId, reason))
                  }}
                  className="rounded-lg border border-red-400/50 px-3 py-1.5 text-xs text-red-300 transition hover:bg-red-500/15 disabled:opacity-50"
                >
                  Hide this post
                </button>
              )}

              {report.status === 'open' && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => act(() => dismissPostReport(report.id))}
                  className={BUTTON}
                >
                  Nothing wrong with it
                </button>
              )}

              {report.status !== 'open' && (
                <span className="self-center text-xs text-muted-foreground">{report.status}</span>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Pager view={view} />
    </div>
  )
}
