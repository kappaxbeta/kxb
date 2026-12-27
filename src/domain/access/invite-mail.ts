import 'server-only'
import { env } from '@/lib/env'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * The one mail that makes somebody an account: GoTrue's invite, rendered from
 * `supabase/templates/invite.html`.
 *
 * Shared by the two places that need it - the backoffice emailing an account
 * invite (`domain/access/actions.ts`) and a space owner inviting an address
 * nobody has signed up with yet (`domain/tenants/invite.ts`). The template is
 * deliberately generic ("somebody made you an account... every space you get
 * invited to"): it carries no space name, because a space's name is text its
 * owner typed, and none of that belongs inside a mail we send from our domain.
 * After they pick a password the space's invitation is waiting for them, since
 * it is addressed to the mailbox the account now has.
 *
 * The note the backoffice copy carried, kept: what arrives is our template, not
 * GoTrue's default, whose link spends the token at GoTrue's own /verify and
 * hands /auth/confirm a URL with no `token_hash` - the invitee lands on
 * /login?error=invalid_link. Ours passes {{ .TokenHash }} through instead.
 * Sending creates the account outright, so it lands on /welcome/password: an
 * account nobody signed up for has no password on it.
 *
 * Mind the budget: GoTrue counts every mail it sends against one server-wide
 * hourly limit (see the gotrue-mail-send-limits note), shared with sign-in
 * links and confirmations.
 */
export async function sendAccountInviteMail(
  email: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = createAdminClient()

  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${env.appUrl()}/welcome/password`,
  })

  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
