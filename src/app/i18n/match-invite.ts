import type { Locale } from '@/domain/i18n/locale'

/**
 * Inviting somebody into a match: the Invite tab in the match's lobby, the
 * same panel in the rail, and the guest door's "open it in the app".
 *
 * Its own dictionary rather than more keys in `battle.ts` and `rail.ts`,
 * because the panel is one component drawn in both places and must say the
 * same thing in both.
 */
export interface MatchInviteDict {
  /** The lobby's two tabs. */
  matchTab: string
  inviteTab: string
  heading: string
  body: string
  make: string
  making: string
  /** Under the code. `{host}` is this site's address. */
  typeItAt: string
  qrLabel: string
  copy: string
  copied: string
  /** Inside the app, where the link goes to the share sheet instead. */
  share: string
  lasts: string
  failed: string
  /** On the guest door, for somebody who has the app. */
  openInApp: string
  openInAppHint: string
}

const EN: MatchInviteDict = {
  matchTab: 'Match',
  inviteTab: 'Invite',
  heading: 'Bring somebody in',
  body: 'Point a phone camera at the code to play in the browser - or scan it in the kxb app under Battle → Join with a code.',
  make: 'Make an invite',
  making: 'Making…',
  typeItAt: 'or type it at {host}/join',
  qrLabel: 'Invite to this match',
  copy: 'Copy the link',
  copied: 'Copied',
  share: 'Share the link',
  lasts: 'Open for a day, and closed once everybody has left the match.',
  failed: 'Could not make an invite',
  openInApp: 'Open in the kxb app',
  openInAppHint: 'Have the app? Play there instead.',
}

const DE: MatchInviteDict = {
  matchTab: 'Match',
  inviteTab: 'Einladen',
  heading: 'Hol jemanden dazu',
  body: 'Mit der Handykamera den Code scannen und im Browser mitspielen - oder in der kxb-App unter Battle → Mit Code beitreten.',
  make: 'Einladung erstellen',
  making: 'Wird erstellt…',
  typeItAt: 'oder auf {host}/join eingeben',
  qrLabel: 'Einladung in dieses Match',
  copy: 'Link kopieren',
  copied: 'Kopiert',
  share: 'Link teilen',
  lasts: 'Einen Tag offen - und zu, sobald alle das Match verlassen haben.',
  failed: 'Einladung konnte nicht erstellt werden',
  openInApp: 'In der kxb-App öffnen',
  openInAppHint: 'Du hast die App? Dann spiel dort.',
}

const BG: MatchInviteDict = {
  matchTab: 'Мач',
  inviteTab: 'Покани',
  heading: 'Доведи някого',
  body: 'Насочи камерата на телефона към кода, за да играеш в браузъра - или го сканирай в приложението kxb в Battle → Влез с код.',
  make: 'Създай покана',
  making: 'Създава се…',
  typeItAt: 'или го въведи на {host}/join',
  qrLabel: 'Покана за този мач',
  copy: 'Копирай линка',
  copied: 'Копирано',
  share: 'Сподели линка',
  lasts: 'Отворена за един ден и затворена, щом всички напуснат мача.',
  failed: 'Поканата не можа да бъде създадена',
  openInApp: 'Отвори в приложението kxb',
  openInAppHint: 'Имаш приложението? Играй там.',
}

const DICTS: Record<Locale, MatchInviteDict> = { en: EN, de: DE, bg: BG }

export function matchInviteDict(locale: Locale): MatchInviteDict {
  return DICTS[locale]
}
