import { Speaking } from '@kxb/tongue'
import { LocaleProvider } from '@/app/i18n/locale-context'
import { readLocale } from '@/app/i18n/preference'

/**
 * The reader's language, for the games that have a page of their own here.
 *
 * In the Arcade `../xp/_runtime/framed.tsx` does the second half. These pages
 * mount a game directly, so it is said here once instead of on each of them.
 */
export default async function ExperimentLayout({ children }: { children: React.ReactNode }) {
  const locale = await readLocale()
  return (
    <LocaleProvider locale={locale}>
      <Speaking locale={locale}>{children}</Speaking>
    </LocaleProvider>
  )
}
