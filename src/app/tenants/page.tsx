import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { signOut } from '@/app/(auth)/actions'
import { CreateTenantForm } from '@/app/tenants/create-tenant-form'
import { GuestPicker } from '@/app/tenants/guest-picker'
import { Lobby } from '@/app/tenants/lobby'
import { readNextSpace } from '@/domain/billing/spaces'
import { isRegistrationOpen } from '@/domain/flags/queries'
import { isRedeemOutcome, refusalForLocale } from '@/domain/promo/application'
import { readLocale } from '@/app/i18n/preference'
import { spacesDict } from '@/app/i18n/spaces'
import { landingPath } from '@/domain/tenants/last-space'
import { readProfileAvatar, readShowXp } from '@/domain/profile/avatar-queries'
import { shopFor } from '@/domain/skins/queries'
import { readDisplayName } from '@/domain/profile/username-queries'
import { listMyInvitations, listMyTenants } from '@/domain/tenants/queries'
import { requireUser } from '@/lib/auth'
import { LAST_SPACE_COOKIE } from '@/lib/last-space'

export const dynamic = 'force-dynamic'

/**
 * The workspace picker - the one page in the app that is not inside a tenant.
 *
 * Note it does not run a projection. Membership comes from tenant_members,
 * which the database trigger keeps current, so this list is never stale even
 * though tenants_read_model might briefly be.
 */
export default async function TenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ promo?: string }>
}) {
  const { user, supabase } = await requireUser()
  const { promo } = await searchParams

  /**
   * A visitor, before any of the member questions below are asked.
   *
   * Both halves of the condition say the same thing and both are worth having.
   * `is_anonymous` comes off the verified JWT and is the definition the rest of
   * the app uses - `requireTenant`, `landingPath`. The missing email is the
   * consequence, and it is the one this page would otherwise have printed:
   * "Signed in as " with nothing after it was the first symptom.
   *
   * Everything below is a member's page - a list from `tenant_members`, a form
   * that makes a space - and a guest has none of the rows any of it reads. See <GuestPicker> for why they get
   * their own view rather than four hidden sections, and in particular why the
   * sign-out button must not be among them.
   */
  if (user.is_anonymous || !user.email) {
    /**
     * `landingPath` answers "where does this session belong" for guests
     * already: the room they were admitted to while the admission is live,
     * `/g/left` once it is not. Reusing it means the way back on this page
     * cannot disagree with the way back everywhere else - and a visitor whose
     * afternoon ended mid-click gets the goodbye page rather than a button
     * leading to a 404.
     */
    const back = await landingPath(supabase, user)
    if (!back.startsWith('/t/')) redirect(back)

    return (
      <GuestPicker
        back={back}
        registrationOpen={await isRegistrationOpen(supabase)}
        locale={await readLocale()}
      />
    )
  }

  const [
    tenants,
    invitations,
    next,
    avatar,
    username,
    wardrobe,
    showXp,
  ] = await Promise.all([
    listMyTenants(supabase, user.id),
    listMyInvitations(supabase),
    readNextSpace(supabase, user.id),
    readProfileAvatar(supabase, user.id),
    readDisplayName(supabase, user.id),
    // The wardrobe, for the locker on the stage: what is owned, what is worn,
    // and whether the shelf is even open. The same read the shop page runs.
    shopFor(supabase, user.id),
    // And which of the two bodies rooms draw. A mode rather than a third body:
    // the locker holds both halves and this says which one is on screen.
    readShowXp(supabase, user.id),
  ])

  const locale = await readLocale()
  const t = spacesDict(locale)

  const active = tenants.filter((tenant) => !tenant.archived)
  const archived = tenants.filter((tenant) => tenant.archived)

  /**
   * Where the ✕ goes back to, and which card the rail lights up first: the
   * space this session last stood in, if it is still one of yours. The proxy
   * rewrites the cookie on every request, so this is simply the most recent
   * room — no extra query, and no re-proving membership beyond the list
   * already fetched.
   */
  const lastSlug = (await cookies()).get(LAST_SPACE_COOKIE)?.value ?? null
  const backSlug = active.find((tenant) => tenant.slug === lastSlug)?.slug ?? null

  /**
   * Everything below the list is server-rendered and handed to the lobby as
   * slots, so the client component decides layout and nothing else. The
   * banner copy, the guard order on `isRedeemOutcome`, and the create-form
   * gate are unchanged from the list-page days — see the histories in
   * `application.ts` and `createTenant`.
   */
  // Always one element, never null or a fragment: this is a slot handed to a
  // Client Component, and React key-checks it as a list when it is not.
  const notices = (
    <div>
      {isRedeemOutcome(promo) && (
        <p className="mb-3 rounded-lg border border-line px-3 py-2.5 text-sm text-ink-muted">
          {promo === 'ok' ? t.promoOk : refusalForLocale(promo, locale)}
        </p>
      )}
    </div>
  )

  return (
    <Lobby
      spaces={active.map(({ id, slug, name, role }) => ({ id, slug, name, role }))}
      archived={archived.map(({ id, slug, name, role }) => ({ id, slug, name, role }))}
      invitations={invitations.map(({ tenantId, tenantName, role }) => ({
        tenantId,
        tenantName,
        role,
      }))}
      avatar={avatar}
      showXp={showXp}
      username={username}
      wardrobe={wardrobe}
      email={user.email ?? ''}
      defaultSlug={backSlug ?? active[0]?.slug ?? null}
      backHref={backSlug ? `/t/${backSlug}` : null}
      locale={locale}
      notices={notices}
      // Bare once spaces exist: the lobby folds the form behind its own "New
      // space" summary, and the boxed version there is a heading in a heading.
      footer={<CreateTenantForm next={next} locale={locale} bare={active.length > 0} />}
      signOutForm={
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-full border border-line px-3 py-1.5 text-sm text-ink-muted transition hover:border-accent hover:text-ink"
          >
            {t.signOut}
          </button>
        </form>
      }
    />
  )
}
