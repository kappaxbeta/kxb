import type { Locale } from '@/domain/i18n/locale'

/**
 * A number of bucks, in words: "1 buck", "5 bucks".
 *
 * The price of a space is an operator's number, so every sentence quoting it
 * has to survive it being one. The sentences take this whole and never decline
 * the noun themselves.
 */
export function bucksIn(locale: Locale, n: number): string {
  if (locale === 'de') return n === 1 ? '1 Buck' : `${n} Bucks`
  if (locale === 'bg') return n === 1 ? '1 бък' : `${n} бъкса`
  return n === 1 ? '1 buck' : `${n} bucks`
}
