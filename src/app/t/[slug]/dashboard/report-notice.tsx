'use client'

import { useEffect, useRef, useState } from 'react'
import { reportBoardPost } from '@/domain/moderation/report-post-action'
import { useLocale } from '@/app/i18n/locale-context'
import { railDict } from '@/app/i18n/rail'
import { useRefusal } from '@/app/i18n/use-refusal'

/**
 * Why this notice is being reported - the form under a notice, after "Report".
 *
 * The chat line's form (`ReportForm` in chat-panel.tsx) for the board, with its
 * words: a reason is required, because "this one" fifty times is a complaint
 * counter, not a queue; the reporter is stamped on the server and never sent.
 * It lands in the backoffice's Reported posts queue.
 */
export function ReportNotice({
  slug,
  postId,
  onDone,
}: {
  slug: string
  postId: string
  onDone: () => void
}) {
  const refusal = useRefusal()
  const t = railDict(useLocale()).chat
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])

  async function submit() {
    setBusy(true)
    setError(null)
    const result = await reportBoardPost(slug, postId, reason)
    setBusy(false)
    if (!result.ok) {
      setError(refusal(result.error))
      return
    }
    // Left up a moment: a form that vanishes looks like one that failed.
    setSent(true)
    setTimeout(onDone, 1600)
  }

  if (sent) {
    return <p className="mt-2 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-600">{t.reported}</p>
  }

  return (
    <div className="mt-2 max-w-[62ch] space-y-2 rounded-xl border border-line/50 bg-surface/70 p-3">
      <input
        ref={input}
        value={reason}
        onChange={(event) => setReason(event.target.value.slice(0, 500))}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && reason.trim().length >= 4) void submit()
          if (event.key === 'Escape') onDone()
        }}
        placeholder={t.reportPlaceholder}
        aria-label={t.reportLabel}
        className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
      />
      {error && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy || reason.trim().length < 4}
          className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-500 transition hover:bg-red-500/30 disabled:opacity-30"
        >
          {busy ? t.reportSending : t.sendReport}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg px-3 py-1.5 text-xs text-ink-muted transition hover:text-ink"
        >
          {t.cancel}
        </button>
      </div>
    </div>
  )
}
