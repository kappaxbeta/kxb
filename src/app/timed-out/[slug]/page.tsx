import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CrashScreen, CRASH_CTA } from '@/app/components/crash-screen'
import { readLocale } from '@/app/i18n/preference'
import { timeoutDict } from '@/app/i18n/timeout'
import { requireUser } from '@/lib/auth'
import { LocalTime } from './local-time'

export const dynamic = 'force-dynamic'

/**
 * Where `requireTenant` sends a member who is timed out of a space.
 *
 * Outside `/t/[slug]` on purpose: everything under it goes through the very
 * door that refused them, so a page there would redirect to itself.
 *
 * Everything is read as the person, not the service role: they are still a
 * member, so they can read the space's row, and the timeout policy lets them
 * read their own. A slug in the URL that is not theirs reads as nothing and
 * sends them back - the page never names a space they do not belong to. Nor
 * one they are no longer timed out of: that is the same redirect, into it.
 */
export default async function TimedOutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { user, supabase } = await requireUser()
  const locale = await readLocale()
  const t = timeoutDict(locale)

  const { data: tenant } = await supabase
    .from('tenants_read_model')
    .select('id, name')
    .eq('slug', slug)
    .maybeSingle()
  if (!tenant) redirect('/tenants')

  const { data: timeout } = await supabase
    .from('tenant_timeouts')
    .select('until, reason')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .gt('until', new Date().toISOString())
    .maybeSingle()
  if (!timeout) redirect(`/t/${slug}`)

  return (
    <CrashScreen
      code="BRB"
      tag={t.tag}
      title={t.title(tenant.name)}
      avatar="penguin-front"
      hue={40}
      body={
        <>
          <p>
            {t.until}: <strong className="text-ink">
              <LocalTime iso={timeout.until} locale={locale} />
            </strong>
          </p>
          {timeout.reason ? (
            <p className="mt-3">
              {t.why} <span className="text-ink">{timeout.reason}</span>
            </p>
          ) : null}
          <p className="mt-4">{t.note}</p>
        </>
      }
    >
      <Link href="/tenants" className={CRASH_CTA}>
        {t.back}
      </Link>
    </CrashScreen>
  )
}
