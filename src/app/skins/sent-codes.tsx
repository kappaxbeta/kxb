'use client'

import { useState } from 'react'
import type { SentCode } from '@/domain/skins/application'

/**
 * Every code you have made to give away, and whether anybody has used it.
 *
 * Read from the database rather than remembered by the page: a released buck
 * has already left the wallet, so a code that lives only on screen is a buck
 * lost to the next refresh.
 */
export function SentCodes({ codes }: { codes: SentCode[] }) {
  const [copied, setCopied] = useState<string | null>(null)

  if (codes.length === 0) return null

  async function copy(entry: SentCode) {
    try {
      await navigator.clipboard.writeText(entry.code)
      setCopied(entry.id)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      // Refused by the browser. The code is selectable text right beside this.
    }
  }

  return (
    <div className="mt-3 border-t border-line/50 pt-3">
      <h2 className="text-sm text-ink">Your codes</h2>
      <p className="mt-0.5 text-xs text-ink-muted">
        Send one to somebody. Whoever redeems it first keeps it, and you can
        redeem it yourself to take it back.
      </p>
      <ul className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
        {codes.map((entry) => (
          <li
            key={entry.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line px-3 py-2 text-xs text-ink-muted"
          >
            <span
              className={`select-all font-mono text-sm ${entry.used ? 'line-through' : 'text-accent-2'}`}
            >
              {entry.code}
            </span>
            <span>{entry.what}</span>
            {entry.used ? (
              <span className="ml-auto">used</span>
            ) : (
              <button
                type="button"
                onClick={() => copy(entry)}
                className="ml-auto rounded-full border border-line px-3 py-1 transition hover:border-accent hover:text-ink"
              >
                {copied === entry.id ? 'Copied' : 'Copy'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
