import { Smartphone } from 'lucide-react'
import type { Locale } from '@/domain/i18n/locale'

/**
 * The phone app's page in the App Store, in the reader's language.
 *
 * English names no country. A phone then opens its own store, and a desktop
 * browser gets the US page, which would be the wrong language for the other two.
 */
export function appStoreHref(locale: Locale): string {
  const country = locale === 'en' ? '' : `${locale}/`
  return `https://apps.apple.com/${country}app/id6841007205`
}

/**
 * The way to the app, as a line of words.
 *
 * A phone and not an apple: Apple's logo may only be used inside its own
 * "Download on the App Store" badge, and that badge next to three pixel-type
 * buttons would be the loudest thing in the hero.
 */
export function AppStoreLink({ label, locale }: { label: string; locale: Locale }) {
  return (
    <a
      href={appStoreHref(locale)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent transition hover:opacity-80"
    >
      <Smartphone aria-hidden className="size-4 shrink-0" />
      {label}
    </a>
  )
}
