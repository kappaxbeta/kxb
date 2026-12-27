'use client'

import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { FrameProps } from '@kxb/xp'
import type { HostCapability } from '@kxb/xp/host'

/**
 * The games this deployment can run, by the name a document uses.
 *
 * ---------------------------------------------------------------------------
 * Why the list is here and not in the engine
 * ---------------------------------------------------------------------------
 * `@kxb/xp` keeps `frame.game` as an opaque string on purpose - see
 * `packages/xp/src/document/frame.ts`. Which games exist is a fact about a
 * *deployment*, exactly like which transport it has, and an engine that owned
 * the list would need editing to add one.
 *
 * ---------------------------------------------------------------------------
 * An entry is a name, a list of needs, and a promise of a component
 * ---------------------------------------------------------------------------
 * Nothing else. `../framed.tsx` builds `FrameProps` out of the document and the
 * platform's own facilities and hands them over, so adding a second game is an
 * entry in this array rather than a branch anywhere.
 *
 * `needs` is checked against the host *before* the component is loaded, so a
 * game that cannot run says so instead of downloading three megabytes to find
 * out. It is the same vocabulary a document uses in `backend.needs`, and the
 * two are checked together: the document says what the level asks of the
 * platform, this says what the *code* cannot start without.
 */
export interface FramedGame {
  /** Matches `frame.game`. Lower-case, dashes - the parser enforces it. */
  id: string
  /** For a refusal that names the game rather than the id. */
  label: string
  /**
   * What this game's code cannot start without.
   *
   * Separate from the document's `backend.needs` and both are enforced. A
   * document can ask for *more* than the game strictly requires - a boxing
   * cartridge that wanted `persistence` so a result is kept - and the platform
   * has to satisfy the union.
   */
  needs: readonly HostCapability[]
  /**
   * What it would use if this page has it, and plays without if it does not.
   *
   * The other half of `needs`, and the split `@kxb/xp/host` has always
   * described: a missing need refuses the game, a missing want degrades it. A
   * game that is good alone and better with company wants `network` - opened
   * from the shelf it is a game against bots, and opened in a room it is the
   * same game with the people who are in it.
   */
  wants?: readonly HostCapability[]
  /**
   * The component itself, code-split, built once when this module loads.
   *
   * ---------------------------------------------------------------------------
   * At module scope, and that is not a style preference
   * ---------------------------------------------------------------------------
   * The first version called `dynamic()` inside a `useMemo` in `../framed.tsx`,
   * so the component was *created during render*. React's compiler refuses it
   * outright and is right to: a component identity built during render is a new
   * type every time the memo invalidates, and a new type remounts - which here
   * would tear down a live WebGL canvas and a joined socket mid-match.
   *
   * Built here, it is one type for the life of the tab.
   *
   * Still code-split, which is the reason it is `dynamic` at all: a static
   * import would put every game in the bundle of every route that can mount an
   * `XpScene` - the editor, the workbench, and every battle room including the
   * ones playing an ordinary level that will never touch one.
   */
  mount: ComponentType<FrameProps>
}

/**
 * One `dynamic` for every entry, so an entry is three fields and a path.
 *
 * `ssr: false` because a framed game is a canvas and a socket, and there is no
 * useful server rendering of either.
 */
const loaded = (label: string, load: () => Promise<{ default: ComponentType<FrameProps> }>) =>
  dynamic(load, {
    ssr: false,
    loading: () => (
      <div className="grid h-full w-full place-items-center text-sm text-white/40">
        Loading {label}…
      </div>
    ),
  })

export const GAMES: readonly FramedGame[] = [
  {
    id: 'boxing',
    label: 'Boxing',
    /**
     * Both, and the transport is why.
     *
     * `realtimeHost`'s topic is `private: true` against a policy of `to
     * authenticated`, so a client with nobody behind it is refused at the
     * socket. Declaring it here means the refusal arrives as a sentence before
     * anything loads rather than as a channel that never connects.
     */
    needs: ['identity', 'network'],
    mount: loaded('Boxing', () =>
      import('./boxing').then((module) => ({ default: module.BoxingFrame })),
    ),
  },
  {
    id: 'maumau',
    label: 'Mau-Mau',
    /**
     * Three, and the third is the one that makes this game possible at all.
     *
     * `arbiter` is not a nicety here the way it is for boxing, which uses one
     * only to record a result. A hand of cards is a *secret*, and there is no
     * version of this game where the deck lives on a player's machine and the
     * game is still worth playing - see
     * `packages/maumau/src/net/arbiter.ts`. Declaring it means a host with no
     * authority - a room with no instance behind it - refuses with a sentence
     * before anything loads, rather than dealing to somebody who can read every
     * hand.
     *
     * `identity` follows from it directly: `xp_arbitrate` reads `auth.uid()`
     * and refuses a caller it cannot name, because an authority that cannot
     * tell two players apart cannot keep a secret from either of them.
     */
    needs: ['identity', 'network', 'arbiter'],
    mount: loaded('Mau-Mau', () =>
      import('./maumau').then((module) => ({ default: module.MaumauFrame })),
    ),
  },
  {
    id: 'dream-restaurant',
    label: 'Peepz My Dream Restaurant',
    /**
     * One, and the two it does not ask for are the interesting half.
     *
     * `identity` because everything this game does is written to *your*
     * homestead: the stream id is derived from the session's own user, and a
     * café opened by nobody has no purse to put a lunch service into.
     *
     * Not `network`, though people can stand in it together. The café's
     * multiplayer is the space's own presence channel - who is standing in *my*
     * café - rather than the frame's topic, because whose café it is decides who
     * is in the room, not which cartridge you opened. See `./cafe.tsx`.
     *
     * Not `persistence` either, and that is not an oversight: `xpStore` is keyed
     * by an XP and this game's saving is keyed by a *member*, in an aggregate
     * that predates the port. A café whose money lived in `xp_store` would be a
     * café whose money the house could not spend.
     */
    needs: ['identity'],
    mount: loaded('Peepz My Dream Restaurant', () =>
      import('./dream-restaurant').then((module) => ({ default: module.DreamRestaurantFrame })),
    ),
  },
  {
    id: 'peepz-world',
    label: 'Peepz World',
    /**
     * The restaurant's argument exactly, and the same purse behind it.
     *
     * The two are one world entered by two doors - see `./homestead.tsx` - so
     * they cannot want different things of a host. Two entries rather than one
     * because they are two cartridges: two things on a shelf, two rooms you can
     * keep, two places to start.
     */
    needs: ['identity'],
    mount: loaded('Peepz World', () =>
      import('./peepz-world').then((module) => ({ default: module.PeepzWorldFrame })),
    ),
  },
  {
    id: 'xoin',
    label: 'Xoin',
    /**
     * Nothing, and it is the only entry here that asks for nothing.
     *
     * Every other game in this list needs a name to play under - a corner, a
     * hand, a purse. A market in `demo` mode needs none: the book is local, the
     * stake is made up, and the price is a pure function of a seed and the
     * clock, so two strangers on the public `/xp` host see the same chart
     * without either of them being anybody.
     *
     * That is what makes this the one cartridge that can be *shown* rather than
     * described - see the note in `./xoin.tsx`. The modes that spend a real
     * purse are refused at the action by the platform, which is where a refusal
     * about money belongs; declaring `identity` here would take the demo down
     * to buy a check the server has to do again regardless.
     */
    needs: [],
    mount: loaded('Xoin', () =>
      import('./xoin').then((module) => ({ default: module.XoinFrame })),
    ),
  },
  {
    id: 'pity',
    label: 'Pity',
    /**
     * Nothing: one player, no wire, and a best score that lives in the browser.
     * Asking for `persistence` would buy a score that follows an account and
     * cost everybody without one the game.
     */
    needs: [],
    mount: loaded('Pity', () =>
      import('./pity').then((module) => ({ default: module.PityFrame })),
    ),
  },
  {
    id: 'pity-bowling-2d',
    label: 'Pity Bowling 2D',
    /**
     * Nothing, Pity's argument again: one player at one lane, and the score
     * is the sheet on the screen. A gutter ball buys you bumpers, not a row
     * in a table.
     */
    needs: [],
    mount: loaded('Pity Bowling 2D', () =>
      import('./pity-bowling-2d').then((module) => ({ default: module.PityBowling2dFrame })),
    ),
  },
  {
    id: 'pity-bowling',
    label: 'Pity Bowling',
    /**
     * Nothing: one player, one lane, and the sheet is drawn in the room. The
     * headset is not a capability the host grants - the game asks the browser
     * for it itself, and offers VR only where there is one.
     */
    needs: [],
    mount: loaded('Pity Bowling', () =>
      import('./pity-bowling').then((module) => ({ default: module.PityBowlingFrame })),
    ),
  },
  {
    id: 'pity-golf',
    label: 'Pity Golf',
    /**
     * Nothing: one player, a course grown from a seed in the browser, and the
     * card on the screen. Sharing a course is a link to the standalone page,
     * not a row anywhere.
     */
    needs: [],
    mount: loaded('Pity Golf', () =>
      import('./pity-golf').then((module) => ({ default: module.PityGolfFrame })),
    ),
  },
  {
    id: 'pity-pinball',
    label: 'Pity Pinball',
    /**
     * Nothing: one player at one table, and the best score lives in the
     * browser it was set in. Asking for `persistence` would buy a score that
     * follows an account and cost everybody without one the game.
     */
    needs: [],
    mount: loaded('Pity Pinball', () =>
      import('./pity-pinball').then((module) => ({ default: module.PityPinballFrame })),
    ),
  },
  {
    id: 'pity-picker',
    label: 'Pity Picker',
    /**
     * Nothing: one player, a maze grown from a seed in the browser, and a best
     * score kept there too. The glitches going easy on you is a rule in the
     * game, not a row anywhere.
     */
    needs: [],
    mount: loaded('Pity Picker', () =>
      import('./pity-picker').then((module) => ({ default: module.PityPickerFrame })),
    ),
  },
  {
    id: 'pity-invasion',
    label: 'Pity Invasion',
    /**
     * Nothing: one player, one board, and a best score kept in the browser.
     * The invaders feeling sorry for you is a rule in the game, not a row in
     * a table.
     */
    needs: [],
    mount: loaded('Pity Invasion', () =>
      import('./pity-invasion').then((module) => ({ default: module.PityInvasionFrame })),
    ),
  },
  {
    id: 'pity-king',
    label: 'Pity King',
    /**
     * Nothing: one player, three towers grown from a seed in the browser, and
     * a best score kept there too. The king going easy on you is a rule in
     * the game, not a row anywhere.
     */
    needs: [],
    mount: loaded('Pity King', () =>
      import('./pity-king').then((module) => ({ default: module.PityKingFrame })),
    ),
  },
  {
    id: 'pity-shooter',
    label: 'Pity Shooter',
    /**
     * Nothing it cannot do without: alone, it is a match against bots on an
     * island grown in the browser. In a room it wants the wire, and then the
     * bots only take the seats nobody is in.
     */
    needs: [],
    wants: ['identity', 'network'],
    mount: loaded('Pity Shooter', () =>
      import('./pity-shooter').then((module) => ({ default: module.PityShooterFrame })),
    ),
  },
  {
    id: 'pity-empire',
    label: 'Pity Empire',
    /**
     * Nothing it cannot do without. Signed in, a war is kept with the account
     * and a second player can sit down in it; otherwise it is kept in this
     * browser and the computer has every other chair.
     */
    needs: [],
    wants: ['identity', 'network', 'saves'],
    mount: loaded('Pity Empire', () =>
      import('./pity-empire').then((module) => ({ default: module.PityEmpireFrame })),
    ),
  },
  {
    id: 'kappa-digital',
    label: 'Kappa Digital',
    /**
     * Nothing it cannot do without. Signed in, a village is kept with the
     * account and can have visitors; otherwise it is kept in this browser, and
     * going to see somebody else still works on a visitor's pass.
     */
    needs: [],
    wants: ['identity', 'network', 'saves'],
    mount: loaded('Kappa Digital', () =>
      import('./kappa-digital').then((module) => ({ default: module.KappaDigitalFrame })),
    ),
  },
  {
    id: 'pity-court',
    label: 'Pity Court',
    /** Both, like Pity Heist: the people are the game, and it takes three of them. */
    needs: ['identity', 'network'],
    mount: loaded('Pity Court', () =>
      import('./pity-court').then((module) => ({ default: module.PityCourtFrame })),
    ),
  },
  {
    id: 'pity-heist',
    label: 'Pity Heist',
    /**
     * Both, and this is the first Pity game that refuses to start without
     * them. The other ones fill an empty seat with a bot; here the empty seat
     * is the point, because no one person can see, unlock and carry.
     */
    needs: ['identity', 'network'],
    mount: loaded('Pity Heist', () =>
      import('./pity-heist').then((module) => ({ default: module.PityHeistFrame })),
    ),
  },
  {
    id: 'pity-huddle',
    label: 'Pity Huddle',
    /** One player and nothing on the wire. Which puzzle they are at is kept in the browser, by the game. */
    needs: [],
    wants: [],
    mount: loaded('Pity Huddle', () =>
      import('./pity-huddle').then((module) => ({ default: module.PityHuddleFrame })),
    ),
  },
  {
    id: 'pity-dungeon',
    label: 'Pity Dungeon',
    /** One player and nothing on the wire. The ghosts are kept in the browser, by the game. */
    needs: [],
    wants: [],
    mount: loaded('Pity Dungeon', () =>
      import('./pity-dungeon').then((module) => ({ default: module.PityDungeonFrame })),
    ),
  },
  {
    id: 'pity-tower',
    label: 'Pity Tower',
    /**
     * Nothing it cannot do without, and the same want as Pity Racer: alone the
     * computer has the other side, and in a room somebody in it does.
     */
    needs: [],
    wants: ['identity', 'network'],
    mount: loaded('Pity Tower', () =>
      import('./pity-tower').then((module) => ({ default: module.PityTowerFrame })),
    ),
  },
  {
    id: 'pity-racer',
    label: 'Pity Racer',
    /**
     * Nothing it cannot do without, and the same want as Pity Shooter: alone
     * the grid is bots, and in a room the people in it take their seats.
     */
    needs: [],
    wants: ['identity', 'network'],
    mount: loaded('Pity Racer', () =>
      import('./pity-racer').then((module) => ({ default: module.PityRacerFrame })),
    ),
  },
  {
    id: 'kappa-paradise',
    label: 'Kappa Paradise',
    /**
     * Nothing it cannot do without: one player, and a village that is kept in
     * the browser when there is nowhere better. With `saves` it is kept with
     * the account instead, and is there on the next machine too.
     */
    needs: [],
    wants: ['saves'],
    mount: loaded('Kappa Paradise', () =>
      import('./kappa-paradise').then((module) => ({ default: module.KappaParadiseFrame })),
    ),
  },
  {
    id: 'pity-deck',
    label: 'Pity Deck',
    /**
     * Nothing: one player, and a run that is kept in the browser. The rivals
     * feeling sorry for you is a rule in the game, not a row anywhere.
     */
    needs: [],
    mount: loaded('Pity Deck', () =>
      import('./pity-deck').then((module) => ({ default: module.PityDeckFrame })),
    ),
  },
  {
    id: 'pity-asteroid',
    label: 'Pity Asteroid',
    /**
     * Nothing: one player, one field, and a best score kept in the browser.
     * The rocks steering round you is a rule in the game, not a row anywhere.
     */
    needs: [],
    mount: loaded('Pity Asteroid', () =>
      import('./pity-asteroid').then((module) => ({ default: module.PityAsteroidFrame })),
    ),
  },
  {
    id: 'kappa-jungle-run',
    label: 'Kappa Jungle Run',
    /**
     * Nothing: one dragon, one jungle, and the best distance kept in the
     * browser along with the colour he was.
     */
    needs: [],
    mount: loaded('Kappa Jungle Run', () =>
      import('./kappa-jungle-run').then((module) => ({ default: module.KappaJungleRunFrame })),
    ),
  },
  {
    id: 'pity-fishing',
    label: 'Pity Fishing',
    /**
     * Nothing: one player, one pier, and a best score kept in the browser.
     * The fish jumping into the bucket is a rule in the game, not a row
     * anywhere.
     */
    needs: [],
    mount: loaded('Pity Fishing', () =>
      import('./pity-fishing').then((module) => ({ default: module.PityFishingFrame })),
    ),
  },
]

export const gameNamed = (id: string): FramedGame | undefined =>
  GAMES.find((game) => game.id === id)
