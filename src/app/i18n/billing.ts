import type { Locale } from '@/domain/i18n/locale'

/**
 * Money: what a space costs, and what has been charged.
 *
 * The one thing never in here is a price. An extra space's is an operator's
 * number, and `bucksIn` words it - a price in a dictionary is a price that gets
 * changed in one language and not the other.
 */
export interface BillingDict {
  /**
   * The promo box, which is mounted here and on the way in.
   *
   * The code itself is never translated - it is typed in, in capitals, and
   * `CAFE24` is `CAFE24` in every language.
   */
  redeem: {
    gotACode: string
    heading: string
    placeholder: string
    checking: string
    redeem: string
    note: string
    accepted: string
    /**
     * What the code carried. Separate sentences because a code carries any
     * combination of them. `{n}` is the number.
     */
    acceptedBucks: string
    acceptedCoins: string
    /** Above the codes themselves. They are shown once and never again. */
    acceptedVouchers: string
  }

  title: string
  goToDashboard: string

  tabs: { status: string; history: string }
  /** `{n}` payments on file. */
  historyCount: string
  somethingWrong: string
  stripeNote: string

  /** What a space costs, which is nearly always nothing. */
  space: {
    heading: string
    body: string
    /** `{price}` is `bucksIn`'s answer. */
    another: string
    closed: string
    yours: string
  }

  /** Somebody still paying for a plan that no longer exists. */
  old: {
    heading: string
    body: string
    /** `{date}` is when it stops. */
    ends: string
    cancel: string
    cancelling: string
    manage: string
    openingStripe: string
  }

  /** Every invoice Stripe has for this address. */
  payments: {
    empty: string
    receipt: string
    pdf: string
  }
}

export const BILLING_EN: BillingDict = {
  redeem: {
    gotACode: 'Got a code?',
    heading: 'Redeem a code',
    placeholder: 'CAFE24',
    checking: 'Checking…',
    redeem: 'Redeem',
    note: 'A code can carry bucks, coins or vouchers to give away.',
    accepted: 'Code accepted.',
    acceptedBucks: '{n} bucks are in your pocket — spend them on skins or another space.',
    acceptedCoins: '{n} coins are in your wallet.',
    acceptedVouchers:
      'Voucher codes to give away. Copy them now — this is the only time they are shown.',
  },

  title: 'Billing',
  goToDashboard: 'Go to dashboard to manage billing',

  tabs: { status: 'Status', history: 'Payment history' },
  historyCount: ' ({n})',
  somethingWrong: 'Something went wrong',
  stripeNote:
    'Payment details are handled entirely by Stripe — your IBAN never reaches this server. What we store is a customer reference, and a log of which invoices succeeded or failed.',

  space: {
    heading: 'Nothing to pay for here',
    body: 'Every space has everything, with no plan and no subscription. Your first one is free.',
    another: 'Another space costs {price}, once.',
    closed: 'Extra spaces are not on sale right now.',
    yours: 'Your spaces',
  },

  old: {
    heading: 'You still have an old subscription',
    body: 'Plans are gone and your space keeps everything without one, so you can cancel it.',
    ends: 'It is cancelled and ends on {date}. Nothing in your space changes.',
    cancel: 'Cancel subscription',
    cancelling: 'Cancelling…',
    manage: 'Open in Stripe',
    openingStripe: 'Opening Stripe…',
  },

  payments: {
    empty:
      'No payments yet. Anything charged to your email address shows up here, including subscriptions set up for you directly.',
    receipt: 'Receipt',
    pdf: 'PDF',
  },
}

export const BILLING_DE: BillingDict = {
  redeem: {
    gotACode: 'Sie haben einen Code?',
    heading: 'Code einlösen',
    placeholder: 'CAFE24',
    checking: 'Wird geprüft …',
    redeem: 'Einlösen',
    note: 'Ein Code kann Bucks, Coins oder Gutscheine zum Weitergeben enthalten.',
    accepted: 'Code angenommen.',
    acceptedBucks: '{n} Bucks liegen in Ihrer Tasche — für Skins oder einen weiteren Space.',
    acceptedCoins: '{n} Coins liegen in Ihrer Wallet.',
    acceptedVouchers:
      'Gutscheincodes zum Weitergeben. Jetzt kopieren — sie werden nur dieses eine Mal angezeigt.',
  },

  title: 'Abrechnung',
  goToDashboard: 'Zur Übersicht, um die Abrechnung zu verwalten',

  tabs: { status: 'Status', history: 'Zahlungsverlauf' },
  historyCount: ' ({n})',
  somethingWrong: 'Da ist etwas schiefgegangen',
  stripeNote:
    'Zahlungsdaten werden vollständig von Stripe verarbeitet — Ihre IBAN erreicht diesen Server nie. Wir speichern eine Kundenreferenz und ein Protokoll darüber, welche Rechnungen erfolgreich waren und welche nicht.',

  space: {
    heading: 'Hier gibt es nichts zu bezahlen',
    body: 'Jeder Space kann alles, ohne Tarif und ohne Abo. Ihr erster ist kostenlos.',
    another: 'Ein weiterer Space kostet einmalig {price}.',
    closed: 'Weitere Spaces sind gerade nicht erhältlich.',
    yours: 'Ihre Spaces',
  },

  old: {
    heading: 'Sie haben noch ein altes Abo',
    body: 'Tarife gibt es nicht mehr, und Ihr Space behält auch ohne Abo alles. Sie können es also kündigen.',
    ends: 'Es ist gekündigt und endet am {date}. An Ihrem Space ändert sich nichts.',
    cancel: 'Abo kündigen',
    cancelling: 'Wird gekündigt …',
    manage: 'In Stripe öffnen',
    openingStripe: 'Stripe wird geöffnet …',
  },

  payments: {
    empty:
      'Noch keine Zahlungen. Alles, was auf Ihre E-Mail-Adresse abgerechnet wird, taucht hier auf — auch Abos, die für Sie direkt eingerichtet wurden.',
    receipt: 'Beleg',
    pdf: 'PDF',
  },
}

export const BILLING_BG: BillingDict = {
  redeem: {
    gotACode: 'Имате код?',
    heading: 'Активиране на код',
    placeholder: 'CAFE24',
    checking: 'Проверява се…',
    redeem: 'Активирай',
    note: 'Кодът може да носи бъксове, монети или ваучери за подарък.',
    accepted: 'Кодът е приет.',
    acceptedBucks: '{n} бъкса са в джоба ви — харчат се за скинове или за още един спейс.',
    acceptedCoins: '{n} монети са в портфейла ви.',
    acceptedVouchers:
      'Кодове за подарък. Копирайте ги сега — показват се само този път.',
  },

  title: 'Плащания',
  goToDashboard: 'Към таблото, за да управлявате плащанията',

  tabs: { status: 'Състояние', history: 'История на плащанията' },
  historyCount: ' ({n})',
  somethingWrong: 'Нещо се обърка',
  stripeNote:
    'Данните за плащане се обработват изцяло от Stripe — вашият IBAN никога не стига до този сървър. Ние пазим клиентска референция и запис кои фактури са минали и кои не.',

  space: {
    heading: 'Тук няма какво да се плаща',
    body: 'Всеки спейс има всичко, без план и без абонамент. Първият ви е безплатен.',
    another: 'Още един спейс струва {price}, еднократно.',
    closed: 'В момента не се продават допълнителни спейсове.',
    yours: 'Вашите спейсове',
  },

  old: {
    heading: 'Все още имате стар абонамент',
    body: 'Плановете вече ги няма и спейсът ви запазва всичко и без абонамент, така че можете да го прекратите.',
    ends: 'Прекратен е и приключва на {date}. В спейса ви нищо не се променя.',
    cancel: 'Прекрати абонамента',
    cancelling: 'Прекратява се…',
    manage: 'Отвори в Stripe',
    openingStripe: 'Stripe се отваря…',
  },

  payments: {
    empty:
      'Още няма плащания. Всичко, таксувано на вашия имейл, се появява тук — включително абонаменти, направени за вас директно.',
    receipt: 'Разписка',
    pdf: 'PDF',
  },
}

const DICTS: Record<Locale, BillingDict> = {
  en: BILLING_EN,
  de: BILLING_DE,
  bg: BILLING_BG,
}

export function billingDict(locale: Locale): BillingDict {
  return DICTS[locale]
}
