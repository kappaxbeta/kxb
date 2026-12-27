import type { LatchWords } from '@/app/components/game-latch'
import type { Locale } from '@/domain/i18n/locale'

/**
 * The shop front: the public list of games and worlds, and one game's page.
 *
 * Its own dictionary rather than a section of `./browse`, and the distinction
 * is who is reading. `browse` is a space's own shelf — a workbench, behind a
 * login, talking about *your* projects and what you may do with them. This is
 * the page a stranger lands on from a shared link, and it is the only place in
 * the app that has to explain what an XP is before anybody has one.
 *
 * Public, but not part of the public *site*: there is no /de/browse, because
 * this page reads its language off the member's own preference rather than off
 * a path. That is why it has a Bulgarian side while the landing page does not -
 * a language reaches this page by being chosen, not by being routed to.
 *
 * The German and Bulgarian here are formal, unlike the app behind the login.
 * Whoever is reading arrived on a shared link and is being told what an XP is;
 * that is a different conversation from the one the rail is having.
 *
 * A level's own name and blurb are never in here. Those are what an author
 * wrote, and the store shows them as written — the same rule the workbench
 * follows.
 */
export interface StoreDict {
  /** The tab and the one line a crawler gets. */
  metaTitle: string
  metaBody: string

  heading: string
  body: string

  /**
   * The band at the very top: a game, running, and the next one after it.
   * Its name and blurb are the level's own; these are the words around them.
   */
  spotlight: {
    kicker: string
    /** What the moving picture shows, for a screen reader. `{name}` is the game. */
    playing: string
  }

  /**
   * The games for one, with a Play button on each - a page of its own, `/arcade`.
   */
  arcade: { title: string; body: string }
  xp: string
  xpBody: string
  misc: string
  miscBody: string
  /**
   * The pen, on the shop front.
   *
   * Its own little section because it is the one thing on this page you can
   * *use* without an account, a space or a download - see the pad on
   * /browse. Six short strings: two for the section, four inside the card.
   */
  xoinggan: {
    title: string
    body: string
    free: string
    chase: string
    idle: string
    written: string
  }
  nothingPublished: string
  /** `{n}` worlds in the whole catalogue, when the page is showing fewer. */
  worldsInCatalogue: string
  seeAllWorlds: string

  /**
   * The tile at the end of the grid, which differs by who is looking.
   *
   * Four destinations and one shape. Each names the *next step* rather than
   * the state it is reporting — a card at the end of a grid of games is not
   * the place to tell somebody they cannot have one.
   */
  makeOne: string
  /** For somebody who can already build. */
  operatorBody: string
  startOne: string
  /** `{space}` is where they would build it. */
  buildInBody: string
  seeTheCreator: string
  /** For everybody else, including nobody at all. */
  strangerBody: string
  seeHowItWorks: string

  /** A card, and the page behind it. */
  noPicture: string
  /**
   * The shelf of cartridges, and the panel one opens.
   *
   * `shelfLabel` names the plain-button list that stands beside the canvas for
   * anybody not using a pointer - see `components/cartridge/shelf.tsx`.
   */
  shelfLabel: string
  openIt: string
  closeSheet: string
  /** The sticker on a cartridge, said in words. */
  joystick: string
  /** `{n}` pieces and `{n}` things it is built from. */
  pieces: string
  pieceOne: string
  things: string
  thingOne: string
  scripted: string

  notFound: string
  back: string
  defaultBlurb: string
  goodFor: string
  builtFrom: string
  /** The four facts across the page, each with a note under it. */
  piecesLabel: string
  architecture: string
  thingsLabel: string
  withRules: string
  kinds: string
  namedBlueprints: string
  scripts: string
  inTheSandbox: string
  rulesOnly: string
  playIt: string
  /** The sticker on a game a gamepad or a joystick can play. */
  gamepad: string
  yoursBecauseTeam: string
  notOpenYet: string
  notOpenBody: string
  seeWhatItDoes: string
  /** The latch on a page that is only a game, and what is behind it. */
  latch: LatchWords
}

export const STORE_EN: StoreDict = {
  metaTitle: 'Thingiverse — games and worlds to play in',
  metaBody:
    'Small games built in a browser, and the places they are played in. Open one and look around; nothing here needs an account.',

  heading: 'Thingiverse',
  spotlight: {
    kicker: 'New on the shelf',
    playing: '{name}, playing by itself',
  },
  body: 'Levels, worlds and the pieces they are built from. Open one and look around — nothing on this page needs an account, and nothing asks you to install anything.',

  arcade: {
    title: 'Arcade',
    body: 'Games for one. Press play and you are in — in the browser, on a phone too.',
  },
  xp: 'XP',
  xpBody: 'A game, not a level. Things break, something is counted, and it ends.',
  xoinggan: {
    title: 'Xoinggan',
    body: 'The pen our rooms are drawn on. Write a word in the box — a cross and a ring for the magic, a bowl with a stem to dance. Chase asks for one and counts them.',
    free: 'Free',
    chase: 'Chase',
    idle: 'write anything',
    written: 'written',
  },
  misc: 'Misc',
  miscBody: 'Places rather than games: arenas, pitches, hangouts, built block by block.',
  nothingPublished:
    'Nothing published yet. The first one here will be a world somebody built in the block builder.',
  worldsInCatalogue: '{n} worlds in the catalogue — ',
  seeAllWorlds: 'see all of them, with the filters',

  makeOne: 'Make one',
  operatorBody:
    'Lay some ground, put things on it, say what happens when they are hit. It opens in the editor.',
  startOne: 'Start one',
  buildInBody: 'You can build it in {space}. Here is what the creator does.',
  seeTheCreator: 'See the creator',
  strangerBody:
    'Build a world out of pieces, give the things in it rules, and play it with other people. In a browser.',
  seeHowItWorks: 'See how it works',

  noPicture: 'No picture of this one yet',
  shelfLabel: 'The games in the store',
  openIt: 'Have a look',
  closeSheet: 'Close',
  joystick: 'Plays with a joystick',
  pieces: '{n} pieces',
  pieceOne: '{n} piece',
  things: '{n} things',
  thingOne: '{n} thing',
  scripted: '· scripted',

  notFound: 'Not found',
  back: '← Thingiverse',
  defaultBlurb: 'A small game built in a browser, out of pieces.',
  goodFor: 'What it is good for',
  piecesLabel: 'Pieces',
  architecture: 'architecture',
  thingsLabel: 'Things',
  withRules: 'with rules on them',
  kinds: 'Kinds',
  namedBlueprints: 'named blueprints',
  scripts: 'Scripts',
  inTheSandbox: 'in the sandbox',
  rulesOnly: 'rules only',
  builtFrom: 'Built from',
  playIt: 'Play it',
  gamepad: 'Gamepad',
  yoursBecauseTeam:
    'Opens in the creator, which is yours because you are on the team. Nobody outside it can open this yet.',
  notOpenYet: 'Not open yet.',
  notOpenBody:
    'XP levels are played inside a space while the creator is still being built.',
  seeWhatItDoes: 'See what the creator does',
  latch: {
    open: 'Leave the game',
    space: 'Back to your space',
    browse: 'Browse games',
    signIn: 'Sign in',
    stay: 'Keep playing',
  },
}

export const STORE_DE: StoreDict = {
  metaTitle: 'Thingiverse — Spiele und Welten zum Mitspielen',
  metaBody:
    'Kleine Spiele, im Browser gebaut, und die Orte, an denen sie gespielt werden. Öffnen Sie eines und sehen Sie sich um; nichts hier braucht ein Konto.',

  heading: 'Thingiverse',
  spotlight: {
    kicker: 'Neu im Regal',
    playing: '{name} spielt sich selbst',
  },
  body: 'Level, Welten und die Bausteine, aus denen sie bestehen. Öffnen Sie eines und sehen Sie sich um — nichts auf dieser Seite braucht ein Konto, und nichts verlangt eine Installation.',

  arcade: {
    title: 'Arcade',
    body: 'Spiele für eine Person. Auf „Spielen“ drücken und los — im Browser, auch auf dem Handy.',
  },
  xp: 'XP',
  xpBody: 'Ein Spiel, kein Level. Dinge gehen kaputt, etwas wird gezählt, und es endet.',
  xoinggan: {
    title: 'Xoinggan',
    body: 'Der Stift, mit dem in unseren Räumen gemalt wird. Schreib ein Wort in das Feld — ein Kreuz und ein Kreis für die Magie, ein Bauch mit Strich zum Tanzen. „Chase“ fragt eins ab und zählt mit.',
    free: 'Frei',
    chase: 'Chase',
    idle: 'schreib irgendwas',
    written: 'geschrieben',
  },
  misc: 'Sonstiges',
  miscBody: 'Orte statt Spiele: Arenen, Plätze, Treffpunkte, Block für Block gebaut.',
  nothingPublished:
    'Noch nichts veröffentlicht. Das Erste hier wird eine Welt sein, die jemand im Blockbauer gebaut hat.',
  worldsInCatalogue: '{n} Welten im Katalog — ',
  seeAllWorlds: 'alle ansehen, mit den Filtern',

  makeOne: 'Eines bauen',
  operatorBody:
    'Boden legen, Dinge daraufstellen, sagen, was passiert, wenn sie getroffen werden. Es öffnet sich im Editor.',
  startOne: 'Eines anfangen',
  buildInBody:
    'Sie können es in {space} bauen. Hier steht, was der Creator kann.',
  seeTheCreator: 'Den Creator ansehen',
  strangerBody:
    'Bauen Sie eine Welt aus Bausteinen, geben Sie den Dingen darin Regeln, und spielen Sie sie mit anderen. Im Browser.',
  seeHowItWorks: 'Ansehen, wie das geht',

  noPicture: 'Von diesem gibt es noch kein Bild',
  shelfLabel: 'Die Spiele im Store',
  openIt: 'Ansehen',
  closeSheet: 'Schließen',
  joystick: 'Mit Joystick spielbar',
  pieces: '{n} Teile',
  pieceOne: '{n} Teil',
  things: '{n} Dinge',
  thingOne: '{n} Ding',
  scripted: '· mit Skripten',

  notFound: 'Nicht gefunden',
  back: '← Thingiverse',
  defaultBlurb: 'Ein kleines Spiel, im Browser gebaut, aus Bausteinen.',
  goodFor: 'Wofür es gut ist',
  piecesLabel: 'Teile',
  architecture: 'Architektur',
  thingsLabel: 'Dinge',
  withRules: 'mit Regeln darauf',
  kinds: 'Arten',
  namedBlueprints: 'benannte Baupläne',
  scripts: 'Skripte',
  inTheSandbox: 'in der Sandbox',
  rulesOnly: 'nur Regeln',
  builtFrom: 'Gebaut aus',
  playIt: 'Spielen',
  gamepad: 'Gamepad',
  yoursBecauseTeam:
    'Öffnet sich im Creator, der Ihnen gehört, weil Sie im Team sind. Von außerhalb kann das noch niemand öffnen.',
  notOpenYet: 'Noch nicht offen.',
  notOpenBody:
    'XP-Level werden in einem Space gespielt, solange der Creator noch gebaut wird.',
  seeWhatItDoes: 'Ansehen, was der Creator kann',
  latch: {
    open: 'Spiel verlassen',
    space: 'Zurück zu Ihrem Space',
    browse: 'Spiele stöbern',
    signIn: 'Anmelden',
    stay: 'Weiterspielen',
  },
}

export const STORE_BG: StoreDict = {
  metaTitle: 'Thingiverse — игри и светове, в които да играете',
  metaBody:
    'Малки игри, направени в браузър, и местата, на които се играят. Отворете някоя и се огледайте; нищо тук не изисква акаунт.',

  heading: 'Thingiverse',
  spotlight: {
    kicker: 'Ново на рафта',
    playing: '{name} се играе сама',
  },
  body: 'Нива, светове и частите, от които са сглобени. Отворете нещо и се огледайте — нищо на тази страница не изисква акаунт и нищо не иска инсталиране.',

  arcade: {
    title: 'Аркада',
    body: 'Игри за един играч. Натиснете „Играйте“ и започвате — в браузъра, и на телефон.',
  },
  xp: 'XP',
  xpBody: 'Игра, не ниво. Неща се чупят, нещо се брои, и накрая свършва.',
  xoinggan: {
    title: 'Xoinggan',
    body: 'Писалката, с която се рисува в стаите ни. Напиши дума в полето — кръст и кръг за магия, кръгче с чертичка за танц. „Chase“ иска по една и брои.',
    free: 'Свободно',
    chase: 'Chase',
    idle: 'напиши каквото искаш',
    written: 'написани',
  },
  misc: 'Разни',
  miscBody: 'Места, а не игри: арени, игрища, сборни точки, построени блок по блок.',
  nothingPublished:
    'Още няма нищо публикувано. Първото тук ще е свят, построен в блоковия строител.',
  worldsInCatalogue: '{n} свята в каталога — ',
  seeAllWorlds: 'вижте всички, с филтрите',

  makeOne: 'Направете една',
  operatorBody:
    'Постелете земя, сложете неща върху нея, кажете какво става, щом ги ударят. Отваря се в редактора.',
  startOne: 'Започнете една',
  buildInBody:
    'Може да го построите в {space}. Ето какво може креаторът.',
  seeTheCreator: 'Вижте креатора',
  strangerBody:
    'Постройте свят от части, дайте правила на нещата в него и го изиграйте с други хора. В браузър.',
  seeHowItWorks: 'Вижте как става',

  noPicture: 'От тази още няма снимка',
  shelfLabel: 'Игрите в магазина',
  openIt: 'Разгледайте',
  closeSheet: 'Затваряне',
  joystick: 'Играе се с джойстик',
  pieces: '{n} части',
  pieceOne: '{n} част',
  things: '{n} неща',
  thingOne: '{n} нещо',
  scripted: '· със скриптове',

  notFound: 'Не е намерено',
  back: '← Thingiverse',
  defaultBlurb: 'Малка игра, направена в браузър, от части.',
  goodFor: 'За какво става',
  piecesLabel: 'Части',
  architecture: 'архитектура',
  thingsLabel: 'Неща',
  withRules: 'с правила върху тях',
  kinds: 'Видове',
  namedBlueprints: 'именувани чертежи',
  scripts: 'Скриптове',
  inTheSandbox: 'в пясъчника',
  rulesOnly: 'само правила',
  builtFrom: 'Построено от',
  playIt: 'Играйте',
  gamepad: 'Геймпад',
  yoursBecauseTeam:
    'Отваря се в креатора, който е ваш, защото сте в екипа. Отвън още никой не може да го отвори.',
  notOpenYet: 'Още не е отворено.',
  notOpenBody:
    'XP нивата се играят в спейс, докато креаторът още се строи.',
  seeWhatItDoes: 'Вижте какво може креаторът',
  latch: {
    open: 'Изход от играта',
    space: 'Обратно към вашето пространство',
    browse: 'Разгледайте игрите',
    signIn: 'Вход',
    stay: 'Продължете играта',
  },
}

/**
 * A table rather than the ternary this was, because the ternary was the bug: it
 * answered English for every locale that was not German, so adding a language
 * compiled cleanly and shipped an untranslated page. A `Record<Locale, …>` makes
 * the next one a build error here instead.
 */
const DICTS: Record<Locale, StoreDict> = { en: STORE_EN, de: STORE_DE, bg: STORE_BG }

export function storeDict(locale: Locale): StoreDict {
  return DICTS[locale]
}
