'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { settleSpaceReport } from '@/domain/moderation/space-report-actions'
import { SPACE_REPORT_LABELS } from '@/app/ovaloffice/reports/space-report-labels'
import type { SpaceReportView } from '@/domain/moderation/space-reports'
import { ErrorNote } from '@/app/components/error-note'

/**
 * Reported spaces - a lobby, its rooms, its name.
 *
 * There is nothing to quote, unlike a message, so each row is the space, the
 * reason, the reporter's note when they left one, and a link to go and look.
 * The verdict is a record: what was actually done happens where it belongs.
 * As everywhere on this page, the reporter is not shown.
 */

const BUTTON =
  'rounded-lg border border-border px-3 py-1.5 text-xs transition hover:bg-secondary disabled:opacity-50'

export function SpaceQueue({ reports }: { reports: SpaceReportView[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function settle(id: string, verdict: 'resolved' | 'dismissed') {
    setError(null)
    startTransition(async () => {
      const result = await settleSpaceReport(id, verdict)
      if (!result.ok) setError(result.error)
      else router.refresh()
    })
  }

  if (reports.length === 0) {
    return <p className="text-sm text-muted-foreground">No reported spaces.</p>
  }

  return (
    <div className="space-y-4">
      <ErrorNote>{error}</ErrorNote>
      <ul className="space-y-3">
        {reports.map((report) => (
          <li key={report.id} className="rounded-xl border border-border bg-secondary/40 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {report.spaceName ?? 'unknown space'}
                  {report.slug && <span className="text-muted-foreground"> ({report.slug})</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(report.createdAt).toLocaleString()}
                  {report.roomId && ' · from inside a room'}
                  {report.status !== 'open' && ` · ${report.status}`}
                </p>
              </div>
              {report.slug && (
                <Link href={`/t/${report.slug}`} className={BUTTON}>
                  Open the space
                </Link>
              )}
            </div>

            <p className="mt-3 text-sm">
              {SPACE_REPORT_LABELS[report.reason] ?? report.reason}
            </p>
            {report.note && (
              <blockquote className="mt-2 whitespace-pre-wrap break-words rounded-lg border-l-2 border-border bg-card px-3 py-2 text-sm">
                {report.note}
              </blockquote>
            )}

            {report.status === 'open' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => settle(report.id, 'resolved')}
                  className={BUTTON}
                >
                  Dealt with
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => settle(report.id, 'dismissed')}
                  className={BUTTON}
                >
                  Nothing to do
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
