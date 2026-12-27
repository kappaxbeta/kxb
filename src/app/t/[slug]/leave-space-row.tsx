'use client'

import { useState, useTransition } from 'react'
import { leaveTenant } from '@/domain/tenants/actions'
import { Icon } from '@/app/t/[slug]/rail-icons'

/**
 * "Leave space", as a row in the account menu.
 *
 * The Leave button already existed - at the foot of the Members page - but the
 * rail only links Members for owners, so a member had no way to reach it: the
 * one person a Leave button is mostly for could not find it. This puts the same
 * action where the rest of "you, here" already lives.
 *
 * A `confirm()` rather than a dialog: leaving is one question with one answer,
 * and coming back takes a new invitation, so it is worth asking - but not worth
 * a modal of its own. The decider still refuses the last owner, and that
 * sentence is printed under the row rather than swallowed.
 */
export function LeaveSpaceRow({
  slug,
  label,
  question,
}: {
  slug: string
  label: string
  question: string
}) {
  const [pending, startTransition] = useTransition()
  const [problem, setProblem] = useState<string | null>(null)

  return (
    <>
      <button
        type="button"
        role="menuitem"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(question)) return
          setProblem(null)
          startTransition(async () => {
            // Success redirects to the space picker; only a refusal returns.
            const result = await leaveTenant(slug)
            if (!result.ok) setProblem(result.error)
          })
        }}
        className="rail-link w-full text-left disabled:opacity-50"
      >
        <span aria-hidden className="rail-link-icon">
          <Icon name="switch" />
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </button>
      {problem ? (
        <p role="alert" className="px-3 pb-1 text-xs text-red-500">
          {problem}
        </p>
      ) : null}
    </>
  )
}
