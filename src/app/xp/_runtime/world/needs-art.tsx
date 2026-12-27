'use client'

import { Component, type ReactNode } from 'react'
import { fill } from '@/app/i18n/fill'
import { useLocale } from '@/app/i18n/locale-context'
import { xpDict } from '@/app/i18n/xp'
import { reportBrowserError } from '@/domain/observability/actions'
import { missingArt, type MissingArt } from '@/app/xp/_runtime/world/missing-art'

/**
 * A level whose models are not on this machine says which ones, and stops.
 *
 * The art is not in every copy of this repository, and one absent file threw
 * all the way to the app's own "something broke" page - which tells the person
 * who could fix it in a minute that there is nothing for them to do.
 *
 * Around the whole level rather than each model: a level missing its walls is
 * not a level with a few gaps, it is a game nobody can play and cannot tell why.
 *
 * Anything that is not a missing model is thrown on, untouched.
 */
export class NeedsArt extends Component<
  { name: string; children: ReactNode },
  { error: unknown }
> {
  state: { error: unknown } = { error: null }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  /**
   * Still written down: on a site that is meant to have every pack, this is a
   * file somebody forgot to ship. Unawaited and swallowed, for the reason the
   * app's own crash page gives - the reader is already looking at the bad news.
   */
  componentDidCatch(error: unknown) {
    if (!missingArt(error)) return
    void reportBrowserError({
      source: 'client',
      message: (error as Error).message,
      path: window.location.pathname,
    }).catch(() => {})
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const missing = missingArt(error)
    if (!missing) throw error
    return <Missing name={this.props.name} {...missing} />
  }
}

function Missing({ name, dir, pack }: MissingArt & { name: string }) {
  const t = xpDict(useLocale()).scene.missingArt
  return (
    <div className="flex h-full w-full items-center justify-center rounded-2xl bg-neutral-950/60 p-8">
      <div className="max-w-md">
        <h2 className="font-pixel text-lg uppercase leading-tight">{t.heading}</h2>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          {fill(t.needs, { name, pack: pack?.label ?? dir })}
        </p>
        {pack ? (
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            {fill(t.from, { author: pack.author })}{' '}
            <a className="underline" href={pack.source} target="_blank" rel="noreferrer">
              {pack.source}
            </a>
          </p>
        ) : null}
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {t.unpack} <code className="font-mono text-xs">{dir}</code>
        </p>
      </div>
    </div>
  )
}
