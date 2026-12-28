# Changelog

This repository is published in releases rather than commit by commit: the work
happens upstream and arrives here as a sync, so a list of ninety commit
subjects would describe a history this tree does not have. Each entry below is
one of those syncs, and says what actually changed *here*.

Dates are the day the sync landed. Versions follow the root `package.json`.

## 0.5.4 — 2026-12-28

No migrations. Run `bun install`: there is one new package in the workspace. There
is no 0.5.3; the number was skipped.

**New**

- The games speak German when the reader's language is German: every packaged game,
  every level, and the names and descriptions on the shelves. Names of games, people
  and creatures stay as they are, and so does the English text. A German and an
  English player can share a room: what travels between them stays English and is
  translated where it is drawn.
- A packaged game says its words through the new `@kxb/tongue`. The English sentence
  is the key, and the German sits in the game's own `src/german.ts`. A level carries
  its German in the `words` block it already had, which may now hold its name and
  description too; a key there can be 600 characters long.

**Changed**

- The magazine, the store tab and `/browse` show the Arcade's cards: a picture, the
  name, a line of facts and the buttons. The drawn cassettes were hard to read on a
  phone. They are still there in the battle wizard and on the project shelf.

**Fixed**

- Pressing a game on a phone could open the one above it. The cassettes were drawn in
  one tall picture, taller than many phones can draw, so it slid away from the places
  you press. The shelves that still draw cassettes now stay inside the phone's limit.

## 0.5.2 — 2026-12-28

Fixes only, no migrations.

**Fixed**

- *Pity Dungeon* could get stuck after you died. A step pressed while the last hit
  was still being shown lost the card with *Go again* on it, and there was no way
  on. The same could happen after clearing a room and after getting out.
- The banner at the top of the Arcade no longer wears the gamepad sticker, which cut
  its description in half. The cards below it and each game's page still have it.

## 0.5.1 — 2026-12-28

Fixes only, no migrations.

**Fixed**

- The Play button on a game's page was a bare strip of colour. It has its padding
  and round corners.
- The link above a game from the Arcade leads back to the Arcade, not to the
  Thingiverse.
- The player no longer shakes on stairs in an XP level. The body leapt up a whole
  step while the camera was still catching up; now they rise together. It showed
  most in *Ladder Run*.
- Walking up a stair no longer plays a jump, and the top of a jump no longer plays
  a landing. Other players look right too, once they have reloaded the page.

## 0.5.0 — 2026-12-27

Everything else upstream has, and one change of rules: there are no plans any more.

**Run the migrations:** `bun install`, then `bun run db:migrate`. There are three.

**What changes for a space you already have**

- **No plans.** xo and xp are gone. Every space holds the same, and nothing asks
  anybody to upgrade. A subscription somebody still has can be ended on the
  billing page.
- **A space holds twenty people** at most, invitations included. Nobody is removed
  from a bigger one, but it cannot take anybody new.
- **One space is free, the next costs bucks.** The price is under *Extra spaces* in
  the backoffice. With the `billing` flag off, all of them are free.

**New**

- **An arcade** at `/arcade` and on the front page: press play, no account. Each game
  has its own page and its own picture when somebody shares the link.
- **An arcade inside a space**, and any level can be played alone from there.
- **Moderation.** Members can report a space, a notice, a message or a world, and the
  backoffice has a queue for each.
- **Forty-five animals**, up from twenty-four, redrawn (`public/xo/peeps-3`). The old
  addresses still work.
- **More characters on the shelf.** The skeletons are here; the others show up once
  their art is, see `docs/assets.md`. The shop no longer offers somebody whose file
  is missing.
- **The studio** has undo, a picture browser for worlds, seats to sit on, and films
  that save as MP4.
- **Lightning and fireworks** from the pen, and smoother walking on a phone.

**Fixed**

- The *XO Universe* menu led to pages this repository does not have. It is gone.
- *Reports* on a world in the backoffice opened a missing page.

Not here on purpose: the channel and book pages, and one game that stays upstream.

## 0.4.0 — 2026-12-27

Twenty-six new games, a gamepad or a joystick in every one, Kappa, and fixes from
people who ran this version offline.

**Coming from 0.3.0, run the migrations:** `bun install`, then `bun run db:migrate`.
There are seventeen new ones, and the app does not work without them. `bun run dev`
also runs them by itself. For a server, see "Upgrading to a new version" in the
README.

- **The Pity games.** Asteroid, Bowling, Bowling 2D, Court, Deck, Dungeon,
  Empire, Fishing, Golf, Heist, Huddle, Invasion, King, Picker, Pinball, Racer,
  Shooter, Tower, and Pity itself. Each is a package of its own under
  `packages/pity*`. None of them needs a file outside this repository.
- **Play from the shop front.** A game one person can play alone opens straight
  from `/browse`, with no account.
- **No internet needed to draw.** The writing inside a 3D level used to fetch its
  font from a CDN, and the whole level waited for it. It uses the font that ships
  here now.
- **Shooter's art ships** (`public/xp/packs/proto`), and a level whose art is
  missing says which pack it needs, who made it and where it goes.
- **p5.js is part of setup.** `setup`, `dev` and `build` all put it in place, and
  a sketch without it says so.
- **Peep Beat** lasts about a minute, ends on a score card, and takes points off
  for a wrong press. **Neon Pond** keeps the swimmer out from under the clock.
- **Saves.** Pity Empire keeps a game with your account
  (`20270313000000_a_war_can_be_put_down_and_picked_up.sql`).
- **Gamepads and joysticks.** Every game under `packages/`, every level and every
  sketch, from the cover to the last card. A plain arcade stick counts as much as
  a controller: `packages/gamepad` reads both.
- **A Controls button in every game.** It shows what is on which button, drawn as
  an arcade stick or as a controller, and lets a player move it. The choice stays
  in the browser.
- **A mapping of your own.** The backoffice has a Gamepad section: one mapping for
  every game, and one for a single game. A level can carry its own in a `pad`
  block, which the editor writes. The player always has the last word.
- **A sticker in `/browse`** on whatever a gamepad plays.
- **Any joystick can be wired up.** Boards do not agree on which button is which
  number. `/ovaloffice/gamepad/wiring` asks you to press each one, once, and every
  game reads that board correctly from then on.
- **Two Kappa games.** Kappa Jungle Run and Kappa Digital, with Kappa the dragon,
  the turtle and the butterfly in twelve colours each (`public/xp/packs/critters`).
- **Five more games.** Floppy Bird, Conway's Gambit, Squish, Zib's Checkup and the
  Xoin market.
- **Pity Asteroid** flies on a stick with one lever: left and right turn, up
  burns, down warps.
- **Kappa to wear.** The dragon, the turtle, the butterfly, a cowboy and a cowgirl
  are on the skin shelf and in the scene studio, in all their colours.
- **The mobile API** (`/api/m/v1`, with its contract in `packages/api`): spaces,
  rooms, chat, matches, the board, the studio and the skin shelf, for a native app
  that signs in with a Supabase token. It is off until somebody opens it: switch on
  *Mobile API* under feature flags in the backoffice, for one space or for all.
  Buying bucks through Apple or Google needs keys of your own (`src/lib/env.ts`)
  and is refused without them. The app itself is not in this repository.
- **Time-outs.** An admin can keep a member out for a while. The app can do it, and
  the web shows the member how long is left.
- **One wrong name no longer freezes a space's coins.** An event that paid a display
  name instead of an account stopped every purse behind it.
- **Free play.** A switch in the backoffice that makes getting into a game cost
  nothing, while the rest of the coin economy keeps running.
- **The database keeps up by itself.** `bun run dev` applies new migrations before it
  starts; `bun run db:migrate` does only that. See "Upgrading to a new
  version" in the README.
- **Seventeen migrations.** Fourteen catch up with upstream. Two close a hole: nobody
  can spend, claim or give away somebody else's bucks. One ends an endless retry
  when two people write at the same moment. Three bring the new characters. Most
  of the rest are tables the mobile API writes to, such as reports, moderators
  and time-outs; the web screens for reports are not here yet. The last three are for the backoffice mapping, the wiring
  and Pity Empire's saves.
- **Three upstream migrations are left out on purpose**: `20270309000000`, which
  caps every space at twenty people, and `20270316000000` and `20270317000000`,
  which sell characters whose art is not in this repository.

A browser may not count a button on a gamepad as a gesture, so the sound can wait
for the first click or key.

## 0.3.0 — 2026-09-04

The economy, and the things it pays for. Ninety-two upstream commits, four
hundred-odd files.

### The coin economy

There is now one kind of play money — a coin — and `src/domain/bank` is the
whole of it: a purse per person, an account per space, and the ledger between
them. It is event-sourced like everything else, so a balance is a fold rather
than a column, and every movement carries a reason (`reasons.ts`) that the
backoffice can read back.

- **A purse you keep when you leave.** The purse belongs to the person, not to
  the space, and survives leaving one.
- **Money reads both ways.** People pay spaces, and spaces pay people —
  match payouts, and an operator putting coins back by hand.
- **Prices climb.** `next.ts` and `prices.ts` price the *n*th of a thing rather
  than the thing, so the first few of anything are free and the plan's ceiling
  is a soft one you can spend past. Blueprints, clips and vehicles are metered
  this way.
- **Vouchers**, for somebody who arrives with nothing.
- `/ovaloffice/money` — who holds what, what moved, and the controls to correct
  it.

Off by default. It is behind a feature flag, because a product that starts
charging for what used to be free without anybody deciding so is a bug.
`docs/product/economy.md` is the long argument for the design; `docs/operations/economy.md`
is what an operator turns on and looks at.

### The thingiverse grows a physics

The blueprint editor was a way to build a static prop. It now builds things
that *do* something:

- **Parts and sockets.** A blueprint has a root model and optional parts, each
  hung on a named socket rather than an index, so re-ordering a list cannot
  silently rearrange a machine.
- **Machines** — states, a fight block and a craft block. One elected client
  drives every machine in a room, the same way one client owns the ball.
- **Things you hold.** Grips, weapons that fire or swing, and a push that
  throws you.
- **Driver-owned motion** — lifts and crushers, whose phase travels on the wire
  while the footprint follows by the cell.
- Four starter sets, so there is something to take apart on the first day.

### Accounts, safety and moderation

- **Closing an account** leaves a tombstone rather than a hole. The row is
  scrubbed, identities are unlinked and the account is banned; the events it
  wrote stay, because deleting them tears holes in everybody else's history.
- **Blocking somebody** is enforced in the chat policy — in the database, not
  only in the client that draws the list.
- **Content reports** land in one polymorphic table, and upholding a report
  hides the content rather than deleting it.

### Around the edges

- **Newsletter signup** with real consent — a double opt-in with tokens, an
  unsubscribe that works without signing in, and a backoffice section that
  shows the wording somebody actually agreed to.
- **A contest the backoffice runs.** Dates come out of
  `src/app/gewinnspiel/dates.ts` rather than being formatted per language in
  the template, and the whole thing switches off from
  `/ovaloffice/gewinnspiel`.
- **Promo codes** can hand over more than a month: bucks, bearer vouchers and
  coins, all granted inside the redemption's transaction.
- **Webcam capture into the animator** (`src/domain/mocap`) — MediaPipe pose
  landmarks retargeted onto the rig. It gives you angles, not travel: the feed
  cannot see where you walked. The runtime and models are vendored by
  `bun run mocap:vendor` and are not committed.
- **Store banners** are configuration plus a template — 72 panels described in
  `src/domain/banners/panels.ts` and painted by `/ovaloffice/banners`. The PNGs
  are generated, not committed.
- **A p5.js sketch cartridge** for XP (`packages/xp/src/sketch`) — a third kind
  of document, whose source lives in the document and runs in an opaque-origin
  iframe.
- **Link previews** — `src/app/og` is the shared card art, drawn by the three
  `opengraph-image` routes (the front page, its German copy, and a guest door).

### Housekeeping

- The phone apps left, upstream. They were never in this tree, but
  `eslint.config.mjs` and `tsconfig.check.json` carried notes about the
  exclusions they had needed; those notes now say where the apps went instead
  of describing a shape neither config has any more.
- `tools/test-core.sh` excludes two more suites. Both want art this repository
  does not ship — one reads model files that are not here, and one reads the
  stand-in dummy rig and measures a pose the modelled legs would have struck.
  See `docs/assets.md`.
- `@mediapipe/tasks-vision` is a new dependency, for the capture page above.
- The three product pages at `/play`, `/create` and `/share` no longer mark a
  tab in the header. The nav they lit up is gone; they are still real pages and
  still wear the shell.

### Known gaps

Two features are in the upstream tree and deliberately not here, because they
are woven into a section this repository does not carry:

- **Shows and episodes** (`src/domain/channels`) and the project-shaped rewrite
  of `/t/[slug]/pages` that sits on top of it. The pages feature here is the
  one that was already here; it works, and it simply did not receive this
  rewrite.
- A handful of tables exist in `supabase/migrations` for both, and
  `src/lib/supabase/database.types.ts` names them. They are inert in a tree
  with no code behind them, and shipping them keeps the generated types honest
  about the schema a `db:reset` produces.

## 0.2.0 and earlier

Not written down at the time. `git log` is the record: the syncs are the
commits titled "sync from upstream `<sha>`", and each one names the upstream
commit it was cut from.
