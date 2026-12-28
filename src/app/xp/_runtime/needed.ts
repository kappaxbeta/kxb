import { describeNeed, type HostCapability } from '@kxb/xp/host'
import type { Locale } from '@/domain/i18n/locale'
import { xpDict } from '@/app/i18n/xp'

/** One thing a page could not give a game, for the middle of a sentence. German keeps its capitals. */
export function needed(need: HostCapability, locale: Locale): string {
  const said = describeNeed(need, xpDict(locale).needs)
  return locale === 'en' ? said.toLowerCase() : said
}
