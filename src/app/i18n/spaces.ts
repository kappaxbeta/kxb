import type { Locale } from '@/domain/i18n/locale'

/**
 * The picker at `/tenants`: your spaces, your invitations, and the two ways to
 * get another one.
 *
 * This page is the hinge between the public site and the app - it is where
 * somebody lands after signing in, and where a guest who wandered in off a link
 * finds out what a space even is. Left in English it would have been the one
 * screen a German member sees between a German sign-in and a German rail.
 *
 * Formal in German and in Bulgarian, unlike the rail and the rooms. Being the
 * hinge is the reason: whoever is reading may have arrived thirty seconds ago
 * on somebody else's link and does not yet have a space, let alone a peep in
 * one. The switch to second person singular happens on the other side of it.
 */
export interface SpacesDict {
  title: string
  /** `{email}` is the account's own address. */
  signedInAs: string
  signOut: string

  invitations: string
  /** `{role}` is the role being offered. */
  asRole: string
  respond: string

  noSpaces: string
  archived: string

  /** A code typed at sign-up was good. */
  promoOk: string

  /** The create form, which also stands alone at the end of the tour. */
  create: {
    title: string
    body: string
    namePlaceholder: string
    nameLabel: string
    urlLabel: string
    submit: string
    creating: string
  }

  /** A second space, which is bought once with bucks. */
  price: {
    /** `{price}` and `{bucks}` are `bucksIn`'s answer. */
    costs: string
    held: string
    submit: string
    voucher: string
    redeem: string
    getBucks: string
    closed: string
  }

  /** The two-step wizard a brand-new account lands in. */
  welcome: {
    step: string
    /** `{name}` is the handle the server suggested instead. */
    takeInstead: string
    nameTitle: string
    nameBody: string
    nameLabel: string
    nameRules: string
    saving: string
    continue: string
    /** `{name}` is the handle they just chose. */
    peepTitle: string
    peepBody: string
    /**
     * Split around the animal, which is not translated: it is an id the pack
     * ships, and the picker beside this sentence is labelled with it.
     */
    youAreLead: string
    youAreTail: string
    enter: string
    back: string
  }

  /**
   * The lobby chrome around the space rail: the one big button, the locker,
   * and the ways out. Everything else the lobby prints is reused from the
   * sections above — `join.*` labels the code field, `guest.back` labels the
   * ✕, `welcome.*` narrates the locker — so these four are only what no other
   * surface says.
   */
  lobby: {
    play: string
    /** The button under the peep that opens the picker. Names the action. */
    locker: string
    lockerTitle: string
    close: string
    /** Filters the list of other spaces. */
    search: string
    /** Summary label the collapsed create form hides behind. */
    newSpace: string
    /**
     * The switch between the locker's two halves: have rooms draw the xp body
     * rather than the peep.
     *
     * A mode, not a costume, and the only control over which body is seen -
     * there used to be a second one here that dressed the *peep* as a
     * mannequin, which was the same question asked twice. An xp body with
     * nothing equipped is the dummy, so this is also how somebody who owns
     * nothing stands in it.
     */
    showXp: string
    /** The XP half of the locker. */
    skins: string
    shop: string
    shopClosed: string
    noSkins: string
  }

  /** Arriving on a six-character code somebody read out. */
  join: {
    title: string
    body: string
    label: string
    placeholder: string
    go: string
    looking: string
    /** The tab, which is not the heading: one names the page, the other opens it. */
    metaTitle: string
  }

  /** What a visitor on a guest link is shown instead of a list. */
  guest: {
    body: string
    belong: string
    open: string
    closed: string
    freeNote: string
    startFree: string
    requestInvite: string
    back: string
  }
}

export const SPACES_EN: SpacesDict = {
  title: 'Spaces',
  signedInAs: 'Signed in as {email}',
  signOut: 'Sign out',

  invitations: 'Invitations',
  asRole: 'as {role}',
  respond: 'Respond',

  noSpaces: 'No spaces yet. Create one below — you will be its first owner.',
  archived: 'Archived',

  promoOk: 'Your code was accepted.',

  create: {
    title: 'New space',
    body: 'You become its owner, and it gets its own event log — a separate slice of the store that nobody outside can read.',
    namePlaceholder: 'Acme Inc',
    nameLabel: 'Space name',
    urlLabel: 'Space URL',
    submit: 'Create space',
    creating: 'Creating…',
  },

  price: {
    costs: 'You have your free space. Another one costs {price}, once.',
    held: 'In your wallet: {bucks}.',
    submit: 'Create space · {price}',
    voucher: 'Voucher code',
    redeem: 'Redeem',
    getBucks: 'Get bucks →',
    closed: 'An account can own one space, and you have yours.',
  },

  guest: {
    body: 'You are visiting on a guest link, so there is nothing to switch between yet.',
    belong: 'Spaces belong to accounts.',
    open: 'Get your own and it will be listed here.',
    closed: 'Sign-ups are invite-only right now.',
    freeNote:
      'An email and a password is the whole of it — your first space is free, with everything in it.',
    startFree: 'Start free — email and password',
    requestInvite: 'Request an invite',
    back: 'Back to the space',
  },

  lobby: {
    play: 'Play',
    locker: 'Change peep',
    lockerTitle: 'Your peep',
    close: 'Close',
    search: 'Search spaces…',
    newSpace: 'New space',
    showXp: 'Stand as your xp body',
    skins: 'Your skin',
    shop: 'Shop →',
    shopClosed: 'See the shelf →',
    noSkins: 'No skins yet — the shop is where they live.',
  },

  welcome: {
    step: 'Step {n} of 2',
    takeInstead: 'Take {name} instead',
    nameTitle: 'What should we call you?',
    nameBody:
      'This is what everyone else sees — in the members list, on the tasks you create, and over your head in the Lounge. We guessed one from your email address; keep it or pick your own. Your email is never shown to anyone.',
    nameLabel: 'Username',
    nameRules:
      '2–32 characters: letters, numbers, hyphens and underscores. You can change it later in Settings.',
    saving: 'Saving…',
    continue: 'Continue',
    peepTitle: 'Pick your peep, {name}.',
    peepBody:
      'Who you are everywhere — every Lounge you belong to, the Café, and the house. Everyone starts as a penguin.',
    youAreLead: 'You are the ',
    youAreTail: '.',
    enter: 'Enter',
    back: 'Back',
  },

  join: {
    title: 'Join',
    body: 'Type the code somebody gave you. Six characters, and it does not matter whether you use capitals.',
    label: 'Your code',
    placeholder: 'ABC234',
    go: 'Go',
    looking: 'Looking…',
    metaTitle: 'Join with a code',
  },
}

export const SPACES_DE: SpacesDict = {
  title: 'Spaces',
  signedInAs: 'Angemeldet als {email}',
  signOut: 'Abmelden',

  invitations: 'Einladungen',
  asRole: 'als {role}',
  respond: 'Antworten',

  noSpaces: 'Noch keine Spaces. Legen Sie unten einen an — Sie sind dann der erste Inhaber.',
  archived: 'Archiviert',

  promoOk: 'Ihr Code wurde angenommen.',

  create: {
    title: 'Neuer Space',
    body: 'Sie werden sein Inhaber, und er bekommt sein eigenes Ereignisprotokoll — einen eigenen Teil des Speichers, den von außen niemand lesen kann.',
    namePlaceholder: 'Acme GmbH',
    nameLabel: 'Name des Space',
    urlLabel: 'Adresse des Space',
    submit: 'Space anlegen',
    creating: 'Wird angelegt …',
  },

  price: {
    costs: 'Ihren kostenlosen Space haben Sie schon. Ein weiterer kostet einmalig {price}.',
    held: 'In Ihrer Wallet: {bucks}.',
    submit: 'Space anlegen · {price}',
    voucher: 'Gutscheincode',
    redeem: 'Einlösen',
    getBucks: 'Bucks holen →',
    closed: 'Ein Konto kann einen Space besitzen, und Sie haben Ihren.',
  },

  guest: {
    body: 'Sie sind über einen Gastlink zu Besuch, es gibt also noch nichts zum Wechseln.',
    belong: 'Spaces gehören zu Konten.',
    open: 'Holen Sie sich einen eigenen, dann steht er hier.',
    closed: 'Anmeldungen sind derzeit nur auf Einladung.',
    freeNote:
      'Eine E-Mail-Adresse und ein Passwort, mehr ist es nicht — Ihr erster Space ist kostenlos, mit allem, was dazugehört.',
    startFree: 'Kostenlos starten — E-Mail und Passwort',
    requestInvite: 'Einladung anfragen',
    back: 'Zurück in den Space',
  },

  lobby: {
    play: 'Spielen',
    locker: 'Peep wechseln',
    lockerTitle: 'Ihr Peep',
    close: 'Schließen',
    search: 'Spaces durchsuchen …',
    newSpace: 'Neuer Space',
    showXp: 'Als XP-Körper stehen',
    skins: 'Ihr Skin',
    shop: 'Shop →',
    shopClosed: 'Zum Regal →',
    noSkins: 'Noch keine Skins — im Shop wohnen sie.',
  },

  welcome: {
    step: 'Schritt {n} von 2',
    takeInstead: 'Stattdessen {name} nehmen',
    nameTitle: 'Wie sollen wir Sie nennen?',
    nameBody:
      'Das sehen alle anderen — in der Mitgliederliste, an den Aufgaben, die Sie anlegen, und über Ihrem Kopf in der Lounge. Wir haben einen Namen aus Ihrer E-Mail-Adresse geraten; behalten Sie ihn oder wählen Sie einen eigenen. Ihre E-Mail-Adresse wird niemandem gezeigt.',
    nameLabel: 'Benutzername',
    nameRules:
      '2–32 Zeichen: Buchstaben, Ziffern, Bindestriche und Unterstriche. Sie können ihn später in den Einstellungen ändern.',
    saving: 'Wird gespeichert …',
    continue: 'Weiter',
    peepTitle: 'Wählen Sie Ihren Peep, {name}.',
    peepBody:
      'Wer Sie überall sind — in jeder Lounge, zu der Sie gehören, im Café und im Haus. Alle fangen als Pinguin an.',
    youAreLead: 'Sie sind ',
    youAreTail: '.',
    enter: 'Hinein',
    back: 'Zurück',
  },

  join: {
    title: 'Beitreten',
    body: 'Tippen Sie den Code ein, den Ihnen jemand gegeben hat. Sechs Zeichen, und Groß- oder Kleinschreibung ist egal.',
    label: 'Ihr Code',
    placeholder: 'ABC234',
    go: 'Los',
    looking: 'Wird gesucht …',
    metaTitle: 'Mit einem Code beitreten',
  },
}

export const SPACES_BG: SpacesDict = {
  title: 'Спейсове',
  signedInAs: 'Влезли сте като {email}',
  signOut: 'Изход',

  invitations: 'Покани',
  asRole: 'като {role}',
  respond: 'Отговорете',

  noSpaces: 'Още няма спейсове. Създайте един по-долу — ще сте неговият първи собственик.',
  archived: 'Архивиран',

  promoOk: 'Кодът ви е приет.',

  create: {
    title: 'Нов спейс',
    body: 'Ставате негов собственик, а той получава свой дневник със събития — отделен дял от хранилището, който отвън никой не може да чете.',
    namePlaceholder: 'Акме ООД',
    nameLabel: 'Име на спейса',
    urlLabel: 'Адрес на спейса',
    submit: 'Създай спейс',
    creating: 'Създава се…',
  },

  price: {
    costs: 'Вече имате безплатния си спейс. Още един струва {price}, еднократно.',
    held: 'В портфейла ви: {bucks}.',
    submit: 'Създай спейс · {price}',
    voucher: 'Код на ваучер',
    redeem: 'Активирай',
    getBucks: 'Вземете бъксове →',
    closed: 'Един акаунт може да притежава един спейс, и вие имате своя.',
  },

  guest: {
    body: 'На гости сте през гост-линк, така че още няма между какво да превключвате.',
    belong: 'Спейсовете принадлежат на акаунти.',
    open: 'Вземете си свой и той ще стои тук.',
    closed: 'Регистрациите в момента са само с покана.',
    freeNote:
      'Имейл и парола, това е всичко — първият ви спейс е безплатен, с всичко в него.',
    startFree: 'Започнете безплатно — имейл и парола',
    requestInvite: 'Поискайте покана',
    back: 'Обратно в спейса',
  },

  lobby: {
    play: 'Играй',
    locker: 'Смяна на пийпа',
    lockerTitle: 'Вашият пийп',
    close: 'Затвори',
    search: 'Търсене на спейсове…',
    newSpace: 'Нов спейс',
    showXp: 'Стой като xp тяло',
    skins: 'Вашият скин',
    shop: 'Магазин →',
    shopClosed: 'Към рафта →',
    noSkins: 'Още няма скинове — живеят в магазина.',
  },

  welcome: {
    step: 'Стъпка {n} от 2',
    takeInstead: 'Вземете {name} вместо това',
    nameTitle: 'Как да ви наричаме?',
    nameBody:
      'Това виждат всички останали — в списъка с членове, върху задачите, които създавате, и над главата ви в лоунджа. Отгатнахме едно име от имейла ви; задръжте го или изберете свое. Имейлът ви не се показва на никого.',
    nameLabel: 'Потребителско име',
    nameRules:
      '2–32 знака: букви, цифри, тирета и долни черти. Може да го смените по-късно в Настройки.',
    saving: 'Запазва се…',
    continue: 'Напред',
    peepTitle: 'Изберете своя пийп, {name}.',
    peepBody:
      'Кой сте навсякъде — във всеки лоундж, към който принадлежите, в кафенето и в къщата. Всички започват като пингвин.',
    youAreLead: 'Вие сте ',
    youAreTail: '.',
    enter: 'Влизане',
    back: 'Назад',
  },

  join: {
    title: 'Присъединяване',
    body: 'Въведете кода, който някой ви е дал. Шест знака, и няма значение дали пишете с главни букви.',
    label: 'Вашият код',
    placeholder: 'ABC234',
    go: 'Давай',
    looking: 'Търси се…',
    metaTitle: 'Присъединяване с код',
  },
}

const DICTS: Record<Locale, SpacesDict> = {
  en: SPACES_EN,
  de: SPACES_DE,
  bg: SPACES_BG,
}

export function spacesDict(locale: Locale): SpacesDict {
  return DICTS[locale]
}
