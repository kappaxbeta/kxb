import type { Metadata } from 'next'
import { DE } from '@/app/i18n/landing'
import { landingAlternates } from '@/app/i18n/locales'
import { Landing, landingTerms } from '@/app/landing'
import { contestIsLive } from '@/domain/contest/settings'
import { AppLanding, appLandingTerms } from '@/app/components/app-landing'
import { isAppShell } from '@/lib/app-shell'

/**
 * The front page in German.
 *
 * A folder rather than a `[locale]` segment at the root, and that is the whole
 * routing decision. A dynamic segment here would sit alongside `t`, `e`, `g`,
 * `s`, `v`, `w` and `world`; static segments win the match so those routes
 * would still resolve, but every unmatched top-level path - a typo, a dead
 * bookmark, a crawler guessing - would fall into it and have to be turned away
 * by hand. Two locales do not need that, and the cost of a third is this file
 * again with two words changed.
 *
 * `/` is left unprefixed on purpose: it is the URL that gets pasted into
 * Discords and unfurled by Slack, and a redirect to `/en` would put a hop in
 * front of the most-shared link on the site for no gain. See `i18n/locales.ts`.
 */
export const metadata: Metadata = {
  title: DE.meta.title,
  description: DE.meta.description,
  alternates: landingAlternates('de'),
}

export default async function HomeDe() {
  /**
   * The same fork `/` makes, and here for the sake of the one person it
   * catches: somebody who followed a German link into the app and would
   * otherwise get the marketing page inside a shell that cannot sell anything.
   * The locale is not read from the browser on this route - the URL said
   * German, which is a stronger statement than a header.
   */
  if (await isAppShell()) {
    return (
      <AppLanding locale="de" {...(await appLandingTerms())} />
    )
  }

  return <Landing {...(await landingTerms('de'))} dict={DE} locale="de" contest={await contestIsLive()} />
}
