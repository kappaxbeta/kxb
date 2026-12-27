import 'server-only'
import { NextResponse } from 'next/server'
import type { CafeReport, HomeReport, HomesteadResponse } from '@kxb/api'
import {
  ambience,
  initialState as cafeInitialState,
  menu,
  ownedStations,
  seats,
  type CafeState,
  type Placed as CafePlaced,
} from '@kxb/dream-restaurant/game'
import type { TileKey } from '@kxb/peepz-world/grid'
import {
  comfort,
  contentsValue,
  extensionTheme,
  initialState as homeInitialState,
  type HomeState,
  type Placed as HomePlaced,
} from '@kxb/peepz-world/game'
import { DEFAULT_DOOR } from '@/domain/homestead/events'
import { dishPrice } from '@/domain/homestead/pricing'
import { homesteadProjection } from '@/domain/homestead/projection'
import {
  homesteadExists,
  listNeighbours,
  readHomestead,
  type HomesteadView,
} from '@/domain/homestead/queries'
import { runProjection } from '@/es/projection'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * The homestead - the till and the three rooms it pays for, from a phone.
 *
 * What the server holds is the room and the till - furniture, ground, coins,
 * served, the door - and every number the phone shows is derived *here* from
 * the same rules packages the game runs, because a native build is a build
 * from March and a rule it computed for itself would be wrong for as long as
 * that phone lives. See `packages/api/src/contract/homestead.ts` for the
 * fuller version of this argument.
 *
 * What is deliberately absent: the lunch rush. Customers, what is sitting on
 * a station, and the clock all live only in the browser tab simulating that
 * café - a live simulation, not a fact worth a round trip, and nothing
 * server-side could answer them from anyway.
 */

/**
 * Lay the workspace's recorded café over a freshly opened one.
 *
 * The same transform `applyHomestead` performs in `src/app/world/cafe/cafe-scene.tsx`
 * (around line 191), replicated here rather than imported: that file is a
 * `'use client'` scene component and this is a route handler. Furniture is
 * replaced wholesale rather than merged - a café that sold its opening crate
 * must not find it back on the phone either.
 */
function applyCafeHomestead(base: CafeState, view: HomesteadView): CafeState {
  const props = new Map<TileKey, CafePlaced>()
  for (const entry of view.props) {
    props.set(entry.tile as TileKey, {
      propId: entry.propId,
      rotY: entry.rotY,
      topper: entry.topper,
    })
  }

  return {
    ...base,
    coins: view.coins,
    served: view.served,
    tiles: new Set([...base.tiles, ...view.ground]),
    props,
  }
}

/**
 * Lay the workspace's recorded room over a freshly built one.
 *
 * The home-scene.tsx equivalent (around line 188), replicated for the same
 * reason `applyCafeHomestead` above is. Bought ground joins whichever themed
 * room it touches, exactly as it did when it was bought.
 */
function applyHomeHomestead(base: HomeState, view: HomesteadView): HomeState {
  const rooms = new Map(base.rooms)
  for (const tile of view.ground) {
    if (rooms.has(tile)) continue
    const theme = extensionTheme({ ...base, rooms }, tile as TileKey)
    rooms.set(tile as TileKey, theme ?? 'living')
  }

  const props = new Map<TileKey, HomePlaced>()
  for (const entry of view.props) {
    props.set(entry.tile as TileKey, { propId: entry.propId, rotY: entry.rotY })
  }

  return { ...base, rooms, props, coins: view.coins }
}

function cafeReport(state: CafeState): CafeReport {
  return {
    tiles: state.tiles.size,
    seats: seats(state).length,
    stations: [...ownedStations(state)].sort(),
    /**
     * Priced at the recipe's sticker price - `dishPrice`, the same function the
     * homestead aggregate prices a bill's ceiling against - and deliberately
     * *not* run through `tipMultiplier`. That multiplier depends on the café's
     * live ambience plus the house and garden's live comfort, which is a fact
     * about a transaction happening right now, not a fact about the menu. A
     * static menu listing on a phone has no transaction to price; it has a
     * card that says what a burger costs.
     */
    menu: menu(state).map((entry) => ({
      name: entry.name,
      price: dishPrice(entry.id) ?? entry.price,
    })),
    ambience: ambience(state),
    props: state.props.size,
  }
}

function homeReport(state: HomeState): HomeReport {
  return {
    comfort: comfort(state),
    worth: contentsValue(state),
    props: state.props.size,
    /**
     * Every themed room the state actually knows about - the plan's own rooms
     * plus whatever has been bought since - rather than only the rooms holding
     * furniture right now. `applyHomeHomestead` starts from `initialState`'s
     * `rooms` map (the authored plan) and only ever adds to it, so an empty
     * living room is still a room; a theme is never dropped for being bare.
     * This is the same map `roomAt` in home-scene.tsx reads walls and floors
     * from, so it is what the game actually renders as "the rooms".
     */
    rooms: [...new Set(state.rooms.values())].sort(),
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, user } = door.context
  if (!door.context.features.cafe) return apiError('notFound', 404, 'No such space.')

  const founded = await homesteadExists(supabase, tenant.id, user.id)

  /**
   * Reading must never found a homestead.
   *
   * Founding appends events, and a purse that springs into being when
   * somebody glances at it from a phone is a write dressed as a read. The
   * browser founds it on first real visit - see `foundHomestead` and
   * `openHomesteadFrame` - and this route answers honestly in the meantime: a
   * zero purse, empty rooms, and the real neighbours list, because who else
   * has a homestead is true whether or not you have opened yours.
   */
  if (!founded) {
    const body: HomesteadResponse = {
      founded: false,
      purse: { coins: 0, served: 0, earned: 0, door: DEFAULT_DOOR },
      cafe: { tiles: 0, seats: 0, stations: [], menu: [], ambience: 0, props: 0 },
      home: { comfort: 0, worth: 0, props: 0, rooms: [] },
      garden: { comfort: 0, worth: 0, props: 0, rooms: [] },
      neighbours: (await listNeighbours(supabase, tenant.id, user.id)).map((n) => ({
        name: n.name,
        door: n.door,
        served: n.served,
      })),
    }
    return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
  }

  // The same line every web reader runs before it looks at a homestead - a
  // read model is only as fresh as the last fold. See `openHomesteadFrame`.
  await runProjection(supabase, homesteadProjection, tenant.id)

  const [cafeView, homeView, gardenView, neighbours] = await Promise.all([
    readHomestead(supabase, tenant.id, user.id, 'cafe'),
    readHomestead(supabase, tenant.id, user.id, 'home'),
    readHomestead(supabase, tenant.id, user.id, 'outdoor'),
    listNeighbours(supabase, tenant.id, user.id),
  ])

  const cafeState = applyCafeHomestead(cafeInitialState(), cafeView)
  const homeState = applyHomeHomestead(homeInitialState('home'), homeView)
  const gardenState = applyHomeHomestead(homeInitialState('outdoor'), gardenView)

  const body: HomesteadResponse = {
    founded: true,
    // The three views share one row, so any one of them carries the purse.
    purse: {
      coins: cafeView.coins,
      served: cafeView.served,
      earned: cafeView.earned,
      door: cafeView.door,
    },
    cafe: cafeReport(cafeState),
    home: homeReport(homeState),
    garden: homeReport(gardenState),
    // userId dropped: the phone has no door screen to put it in yet.
    neighbours: neighbours.map((n) => ({ name: n.name, door: n.door, served: n.served })),
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
