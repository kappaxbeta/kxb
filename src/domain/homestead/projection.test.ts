import { describe, expect, test } from 'bun:test'
import type { HomesteadEvent } from '@/domain/homestead/events'
import { homesteadProjection, ownerOf } from '@/domain/homestead/projection'
import type { Client } from '@/es/store'
import type { StoredEvent } from '@/es/types'

/**
 * Whose purse an event moves.
 *
 * One function, tested on its own, because it is where coins went missing. The
 * rest of this projection needs a database; this does not, and this is the part
 * that was wrong.
 *
 * The bug it pins: `events.actor_id` is `auth.uid()`, forced by RLS inside
 * `append_events` - `metadata.actorId` does not override it. So the credit half
 * of a transfer, written to the *recipient's* stream by the *sender's* session,
 * carries the sender as its actor. Reading the actor moved the sender's purse,
 * and the version guard on the wrong row then usually skipped the write
 * entirely. Sender debited, nobody credited, nothing logged.
 */

const RECIPIENT = '11111111-1111-4111-8111-111111111111'
const WINNER = '22222222-2222-4222-8222-222222222222'

function stored(
  event: HomesteadEvent,
  actorId: string | null,
): StoredEvent<HomesteadEvent> {
  return {
    ...event,
    globalSeq: 1,
    tenantId: 'space',
    streamId: 'stream',
    streamType: 'homestead',
    version: 1,
    actorId,
    createdAt: '2026-09-01T00:00:00.000Z',
  } as StoredEvent<HomesteadEvent>
}

describe('an event on your own stream', () => {
  test('belongs to whoever did it', () => {
    // The original rule, and still right for everything self-inflicted: a
    // catch-up run triggered by one member folds a colleague's events, and the
    // sofa belongs to whoever bought it - not to whoever loaded the page.
    const event = stored(
      { type: 'CoinsSpent', data: { on: 'thing', what: 'a bench', cost: 4 } },
      'buyer',
    )
    expect(ownerOf(event)).toBe('buyer')
  })
})

describe('an event on somebody else s stream', () => {
  test('belongs to the owner it names, not to the actor', () => {
    const event = stored(
      {
        type: 'CoinsReceived',
        data: { from: 'sender', amount: 10, transfer: 't', owner: RECIPIENT },
      },
      // The sender is signed in. RLS writes them as the actor even though the
      // event lands on the recipient's stream - this is the whole bug.
      'sender',
    )
    expect(ownerOf(event)).toBe(RECIPIENT)
  })

  test('a battle payout credits the winner, not whoever reported the result', () => {
    const event = stored(
      {
        type: 'CoinsEarned',
        data: { amount: 10, reason: 'battle-win', owner: WINNER, what: 'Coliseum' },
      },
      'whoever-ran-the-projection',
    )
    expect(ownerOf(event)).toBe(WINNER)
  })
})

describe('the edges', () => {
  test('a transfer written before owner existed still falls back to the actor', () => {
    // Faithful rather than correct. Those events were misattributed when they
    // were written and a rebuild reproduces that; the coins are findable in the
    // log by their transfer id, and putting them back is a decision somebody
    // makes, not something a projection may do on its own.
    const event = stored(
      { type: 'CoinsReceived', data: { from: 'sender', amount: 10, transfer: 't' } },
      'sender',
    )
    expect(ownerOf(event)).toBe('sender')
  })

  test('an empty owner is not an owner', () => {
    const event = stored(
      { type: 'CoinsReceived', data: { from: 'a', amount: 1, transfer: 't', owner: '' } },
      'actor',
    )
    expect(ownerOf(event)).toBe('actor')
  })

  test('a name is not an owner, and does not fall back to the actor', () => {
    // Alpha, 2026-12-04, verbatim. The projection threw on this row and every
    // purse in the space froze behind it. The actor is the one who was knocked
    // out, so crediting them instead would be a second mistake.
    const event = stored(
      {
        type: 'CoinsEarned',
        data: { amount: 1, reason: 'battle-kill', owner: 'kappa', what: 'a knockout' },
      },
      RECIPIENT,
    )
    expect(ownerOf(event)).toBeNull()
  })

  test('and the projection walks past it without touching the database', async () => {
    // What matters to the space: `runProjection` only saves its cursor if this
    // resolves, so a throw here is every later purse event never being folded.
    const untouchable = new Proxy({} as Client, {
      get() {
        throw new Error('invalid input syntax for type uuid: "kappa"')
      },
    })
    const event = stored(
      { type: 'CoinsEarned', data: { amount: 1, reason: 'battle-kill', owner: 'kappa' } },
      RECIPIENT,
    )
    await expect(homesteadProjection.handle(untouchable, event)).resolves.toBeUndefined()
  })

  test('an event with neither cannot be placed', () => {
    // Skipped rather than written against a null, which would collect every
    // unattributable movement into one row that means nothing.
    const event = stored({ type: 'PropMoved', data: { place: 'cafe', from: '0,0', to: '1,0', rotY: 0 } }, null)
    expect(ownerOf(event)).toBeNull()
  })
})
