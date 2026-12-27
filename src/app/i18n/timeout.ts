import type { Locale } from '@/domain/i18n/locale'

/**
 * The page a timed-out member lands on (`/timed-out/[slug]`), and nothing else.
 * See src/domain/tenants/moderation.ts for what a timeout is.
 */
export interface TimeoutDict {
  tag: string
  title: (space: string) => string
  until: string
  why: string
  note: string
  back: string
}

const EN: TimeoutDict = {
  tag: 'Timed out',
  title: (space) => `You are timed out of ${space}`,
  until: 'You can come back',
  why: 'The reason given:',
  note: 'A moderator or an admin of the space did this. It ends on its own - your membership and everything you made are still there.',
  back: 'Your spaces',
}

const DE: TimeoutDict = {
  tag: 'Auszeit',
  title: (space) => `Sie haben eine Auszeit in ${space}`,
  until: 'Sie können zurückkommen',
  why: 'Der angegebene Grund:',
  note: 'Ein Moderator oder Admin des Raums hat das veranlasst. Es endet von selbst - Ihre Mitgliedschaft und alles, was Sie gebaut haben, bleiben erhalten.',
  back: 'Ihre Räume',
}

const BG: TimeoutDict = {
  tag: 'Пауза',
  title: (space) => `Имаш пауза в ${space}`,
  until: 'Можеш да се върнеш',
  why: 'Посочената причина:',
  note: 'Направи го модератор или админ на пространството. Изтича от само себе си - членството ти и всичко, което си направил, остават.',
  back: 'Твоите пространства',
}

const DICTS: Record<Locale, TimeoutDict> = { en: EN, de: DE, bg: BG }

export function timeoutDict(locale: Locale): TimeoutDict {
  return DICTS[locale]
}
