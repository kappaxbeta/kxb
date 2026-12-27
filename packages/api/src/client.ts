/**
 * The typed client — one file per subject, composed here.
 *
 * ---------------------------------------------------------------------------
 * What is in this file and what is not
 * ---------------------------------------------------------------------------
 * Only the assembly. `./client/core.ts` holds the one piece of machinery every
 * call goes through - the token question, the timeout, the mapping of every
 * platform's transport failure onto one `ApiError` - and each `./client/<subject>.ts`
 * holds the handful of methods for one part of the product.
 *
 * The split is the same one the contract has, for the same reason: the method
 * list grows a group per feature and two people add groups at the same time,
 * while the machinery changes about twice a year. Keeping them in one file
 * meant every new screen edited the file that decides how *every* request
 * behaves, and every pair of hands edited the same three hundred lines.
 *
 * `ApiClient` is the intersection of the group interfaces, so a caller still
 * writes `api.rooms(slug)` and never learns there are eleven files. Adding a
 * subject is a file, one line in the type and one line in the object.
 */

import { createRequest, type ApiClientOptions } from './client/core'
import { arcadeApi, type ArcadeApi } from './client/arcade'
import { browseApi, type BrowseApi } from './client/browse'
import { chatApi, type ChatApi } from './client/chat'
import { homesteadApi, type HomesteadApi } from './client/homestead'
import { invitationsApi, type InvitationsApi } from './client/invitations'
import { looksApi, type LooksApi } from './client/looks'
import { bucksApi, type BucksApi } from './client/bucks'
import { moderationApi, type ModerationApi } from './client/moderation'
import { meApi, type MeApi } from './client/me'
import { accountApi, type AccountApi } from './client/account'
import { membersApi, type MembersApi } from './client/members'
import { pagesApi, type PagesApi } from './client/pages'
import { roomsApi, type RoomsApi } from './client/rooms'
import { spacesApi, type SpacesApi } from './client/spaces'
import { boardApi, type BoardApi } from './client/board'
import { bodiesApi, type BodiesApi } from './client/bodies'
import { paletteApi, type PaletteApi } from './client/palette'
import { goalsApi, type GoalsApi } from './client/goals'
import { standingsApi, type StandingsApi } from './client/standings'
import { studioApi, type StudioApi } from './client/studio'
import { sceneMakingApi, type SceneMakingApi } from './client/scene-making'
import { playbackApi, type PlaybackApi } from './client/playback'
import { actionsApi, type ActionsApi } from './client/actions'
import { tasksApi, type TasksApi } from './client/tasks'
import { thingsApi, type ThingsApi } from './client/things'
import { worldsApi, type WorldsApi } from './client/worlds'
import { xpsApi, type XpsApi } from './client/xps'
import { battlesApi, type BattlesApi } from './client/battles'
import { groundsApi, type GroundsApi } from './client/grounds'
import { settingsApi, type SettingsApi } from './client/settings'
import { visitorsApi, type VisitorsApi } from './client/visitors'

export { ApiError, type ApiClientOptions, type Request } from './client/core'

/**
 * Discovery, which is deliberately *not* a method on the client.
 *
 * Everything below `ApiClient` needs a base URL and a token. These three
 * functions are what runs before either exists: an address somebody typed,
 * resolved to a service that says which auth server to ask for a session. A
 * method on a client you cannot build yet would be a lie about the order.
 */
export {
  discoverService,
  readService,
  reachableFrom,
  serviceCandidates,
  type DiscoverOptions,
  type DiscoveredService,
} from './client/service'

/** Making an account: before there is a token, so not a client method either. */
export { signUpAt } from './client/signup'

/**
 * Everything a phone can ask for.
 *
 * An intersection rather than one declared interface: each group owns its own
 * shape next to the methods that satisfy it, so a signature and its
 * implementation cannot drift into different files.
 */
export type ApiClient = MeApi &
  AccountApi &
  LooksApi &
  BucksApi &
  ModerationApi &
  InvitationsApi &
  SpacesApi &
  MembersApi &
  RoomsApi &
  ChatApi &
  WorldsApi &
  TasksApi &
  PagesApi &
  BoardApi &
  BodiesApi &
  PaletteApi &
  GoalsApi &
  StandingsApi &
  StudioApi &
  SceneMakingApi &
  PlaybackApi &
  ActionsApi &
  HomesteadApi &
  ThingsApi &
  BrowseApi &
  ArcadeApi &
  XpsApi &
  BattlesApi &
  GroundsApi &
  SettingsApi &
  VisitorsApi

export function createApiClient(options: ApiClientOptions): ApiClient {
  const request = createRequest(options)

  return {
    ...meApi(request),
    ...accountApi(request),
    ...looksApi(request),
    ...bucksApi(request),
    ...moderationApi(request),
    ...invitationsApi(request),
    ...spacesApi(request),
    ...membersApi(request),
    ...roomsApi(request),
    ...chatApi(request),
    ...worldsApi(request),
    ...tasksApi(request),
    ...pagesApi(request),
    ...boardApi(request),
    ...bodiesApi(request),
    ...paletteApi(request),
    ...goalsApi(request),
    ...standingsApi(request),
    ...studioApi(request),
    ...sceneMakingApi(request),
    ...playbackApi(request),
    ...actionsApi(request),
    ...homesteadApi(request),
    ...thingsApi(request),
    ...browseApi(request),
    ...arcadeApi(request),
    ...xpsApi(request),
    ...battlesApi(request),
    ...groundsApi(request),
    ...settingsApi(request),
    ...visitorsApi(request),
  }
}
