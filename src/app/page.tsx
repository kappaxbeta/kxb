import type { Metadata } from 'next'
import { AppLanding, appLandingTerms } from '@/app/components/app-landing'
import { readLocale } from '@/app/i18n/preference'
import { EN } from '@/app/i18n/landing'
import { landingAlternates } from '@/app/i18n/locales'
import { Landing, landingTerms } from '@/app/landing'
import { contestIsLive } from '@/domain/contest/settings'
import { isAppShell } from '@/lib/app-shell'

/**
 * The front page says what it is, rather than what it is called.
 *
 * The root layout's title is the product name, which is the right default for
 * every page inside a workspace - a tab reading "Pages" wants the app's name
 * next to it. This page is the one that gets *shared*, and an unfurl reading
 * "Virtual Team Lobby App" is a category, not an invitation. The headline
 * is the sentence that actually explains the thing, so it is the title.
 *
 * "Room" rather than "team space", and that is the whole repositioning. A team
 * space is judged on whether anybody opens it on day thirty, which is the
 * metric that closed every product in this category. A room is judged on the
 * time somebody was actually in it - an afternoon, a Tuesday night, ten
 * minutes at 3am - and is not expected to be moved into.
 *
 * Deliberately not "venue", which was the first draft of this. Venue is the
 * right word for a jam with two hundred people and the wrong one for two night
 * porters kicking a ball about on their break, and the second group is not a
 * rounding error on the first - see AUDIENCES in `landing.tsx`.
 *
 * English is unprefixed and this is it. `/de` is the same page in German; the
 * words for both live in `@/app/i18n/landing`.
 */
export const metadata: Metadata = {
  title: EN.meta.title,
  description: EN.meta.description,
  alternates: landingAlternates('en'),
}

export default async function Home() {
  /**
   * The installed app gets a different page - see `<AppLanding>` for what
   * "softer" turned into and why the pitch is the wrong thing to open with on
   * somebody's own home screen.
   *
   * `isAppShell` carries a note saying it is deliberately not called from a
   * page, because `headers()` makes a route dynamic and the marketing pages are
   * static for everybody on the web. It does not apply here and it is worth
   * saying why rather than looking like it was ignored: this page has never
   * been static. `landingTerms` reads the session on the first line, so `/` is
   * already rendered per request, and the header read costs nothing on top.
   * `/play`, `/create`, `/share` and the legal pages are the ones that note is
   * protecting, and none of them do this.
   *
   * The locale comes from the phone rather than from the URL. The shell only
   * ever opens `/`, so there is no `/de` for it to land on and the browser's
   * own language list is the only statement of intent that exists - which is
   * exactly the case `readLocale` falls back to.
   */
  if (await isAppShell()) {
    const locale = await readLocale()
    return <AppLanding locale={locale} {...(await appLandingTerms())} />
  }

  return <Landing {...(await landingTerms('en'))} dict={EN} locale="en" contest={await contestIsLive()} />
}
