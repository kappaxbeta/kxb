import { NextResponse } from 'next/server'
import { modelUrl } from '@kxb/xp/packs'
import { z } from 'zod'
import type { LooksResponse } from '@kxb/api'
import { AVATARS, avatarShotUrl, avatarUrl, isKnownAvatar } from '@/domain/lounge/avatars'
import { readProfileAvatar, readShowXp } from '@/domain/profile/avatar-queries'
import { showSkinInLounge, wearAvatar, wearSkin } from '@/domain/profile/looks'
import { ownsSkin, skinThumbUrl } from '@/domain/skins/application'
import { shopFor } from '@/domain/skins/queries'
import { apiError, requireBearerUser } from '@/lib/mobile/auth'

/**
 * Your two bodies, and the way to change them.
 *
 * ---------------------------------------------------------------------------
 * Two bodies, kept side by side
 * ---------------------------------------------------------------------------
 * Everybody has a peep on `profile_avatars` and an XP body on `profile_skins`,
 * and neither is spent by the other - which is the rule the web app had to
 * learn twice, so it is stated here rather than re-derived by whoever writes
 * the next client. Picking an animal does not take a skin off. Equipping a
 * skin does not put it in the lounge. Which one a world draws is a third
 * switch, `inLounge`, and it is the only control over that - an XP body with
 * nothing equipped is the dummy, so turning it on with an empty shelf is how
 * somebody who owns no skin stands in the mannequin. There was briefly a fourth
 * answer, `asDummy`, that dressed the *peep* as one; it is gone.
 *
 * ---------------------------------------------------------------------------
 * Two URLs per body, and they are not interchangeable
 * ---------------------------------------------------------------------------
 * `shot` is a picture, pre-rendered, for a grid of tiles. `model` is a `.glb`
 * and is only ever handed to a renderer. The web learned this one the hard way
 * on the guest door - a GLB in an `<img>` renders nothing at all - so both are
 * sent, named for what they are, and a phone never has to build either.
 *
 * Absolute paths from the app's origin, not full URLs: the app already knows
 * where it is, and a hard-coded host in a stored response is how a staging
 * build ends up asking production for its pictures.
 */

export async function GET(request: Request) {
  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user, supabase } = auth

  /**
   * The mode is read beside the peep rather than beside the skin, because that
   * is where it lives: it has to outlive stripping the XP body back to nothing,
   * and `wearSkin(null)` deletes the skin row. `shopFor` deliberately does not
   * carry it either - it is a mode, not a purchase.
   */
  const [avatar, inLounge, shop] = await Promise.all([
    readProfileAvatar(supabase, user.id),
    readShowXp(supabase, user.id),
    shopFor(supabase, user.id),
  ])

  const body: LooksResponse = {
    peeps: AVATARS.map((name) => ({
      model: name,
      shot: avatarShotUrl(name),
      file: avatarUrl(name),
    })),
    peep: avatar,
    shopOpen: shop.open,
    // The same count the web wallet shows - unspent vouchers, whatever put
    // them there. See the note on `LooksResponse.bucks`.
    bucks: shop.vouchers.length,
    /**
     * The shelf, plus the colours of whatever you own.
     *
     * A colourway is a `skins` row with `variantOf` set, and the web shop draws
     * those as swatches on one card. This contract has no swatches and no
     * grouping, and adding them would be a protocol change reaching into a
     * shipped app - so the phone gets the flatter, still-true version: a colour
     * you may wear is a wearable of its own, and a colour of a skin you do not
     * own is not shown at all.
     *
     * That last clause is the one doing work. A colour is priced at zero in
     * both currencies because it is never sold, so listing it to a non-owner
     * would put a body on the phone's shelf marked free that the database
     * refuses to hand over - see the trigger on `skin_ownership`.
     */
    skins: shop.skins
      .filter((skin) => !skin.variantOf || ownsSkin(skin, shop.owned))
      .map((skin) => ({
        // The id *is* the model path - `adventurers/Knight` - which is why one
        // field does the work of two everywhere a skin is drawn.
        model: skin.id,
        name: skin.name,
        tier: skin.tier,
        owned: ownsSkin(skin, shop.owned),
        cost: skin.voucherCost,
        shot: skinThumbUrl(skin.id),
        file: modelUrl(skin.id),
      })),
    skin: shop.chosen,
    inLounge,
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}

/**
 * Putting one on.
 *
 * One endpoint for three writes rather than three endpoints, because they are
 * three answers to the same question - what do I look like - and a phone that
 * had to know which URL corresponds to which kind of body would be a phone that
 * knows something about our tables.
 *
 * The writes themselves are `src/domain/profile/looks.ts`, which is also what
 * the web's Server Actions call: the columns those upserts do and do not name
 * are load-bearing, and there is exactly one copy of them.
 */
const WearSchema = z.discriminatedUnion('wear', [
  z.object({ wear: z.literal('peep'), model: z.string().min(1).max(64) }),
  // Null strips the XP body back to the dummy, which is what it is before it
  // is dressed.
  z.object({ wear: z.literal('skin'), model: z.string().min(1).max(128).nullable() }),
  z.object({ wear: z.literal('lounge'), on: z.boolean() }),
])

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return apiError('invalid', 400, 'That request had no body.')
  }

  const parsed = WearSchema.safeParse(payload)
  if (!parsed.success) return apiError('invalid', 400, 'That is not a body you can wear.')

  const auth = await requireBearerUser(request)
  if (!auth.ok) return auth.response

  const { user, supabase } = auth
  const command = parsed.data

  if (command.wear === 'peep') {
    /**
     * Checked against the roster here as well as by the schema.
     *
     * `chooseAvatarSchema` does the same on the web, and the reason is the same:
     * an unknown animal is a model URL that 404s inside a renderer, which shows
     * up as a body that is simply missing rather than as an error anybody can
     * read.
     */
    if (!isKnownAvatar(command.model)) {
      return apiError('invalid', 400, 'Unknown animal.')
    }

    const result = await wearAvatar(supabase, user.id, command.model)
    if (!result.ok) return apiError('blocked', 403, result.error)
  } else if (command.wear === 'skin') {
    // Ownership is the row policy's decision, not this route's. A skin nobody
    // owns comes back as a refusal in a sentence.
    const result = await wearSkin(supabase, user.id, command.model)
    if (!result.ok) return apiError('blocked', 403, result.error)
  } else {
    const result = await showSkinInLounge(supabase, user.id, command.on)
    if (!result.ok) return apiError('blocked', 403, result.error)
  }

  return new NextResponse(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
