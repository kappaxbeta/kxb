import { describe, expect, test } from 'bun:test'
import { chargeEntry } from '@/domain/battle/wages'
import { takeToll } from '@/domain/rooms/toll'
import type { Client } from '@/es/store'

/**
 * Free play waives what stands between a player and a game, and only that.
 *
 * Driven through the two real callers with a client that records what it was
 * asked. A charge begins by loading the payer's stream, so "did this reach the
 * event log" is the whole question - and `economy` is on throughout, because
 * with it off nothing charges and every test here would pass for the wrong
 * reason.
 */

const REACHED_A_PURSE = 'reached a purse'

function client(options: { freePlay: boolean; priceOnce?: number }) {
  const rows: Record<string, unknown> = {
    battles_read_model: { xp_id: 'xp-1' },
    xps_read_model: { owner_id: 'owner', name: 'A level', price_once: options.priceOnce ?? 0 },
    battle_participants: [{ user_id: 'player' }],
    xp_purchases: [],
  }
  const calls: string[] = []

  const fake = {
    rpc: async (name: string) => {
      calls.push(name)
      if (name === 'resolve_features') {
        return { data: { economy: true, free_play: options.freePlay }, error: null }
      }
      return { data: true, error: null }
    },
    from: (table: string) => {
      calls.push(table)
      // Anything not listed above is the event log or a purse.
      if (!(table in rows)) throw new Error(REACHED_A_PURSE)

      const answer = { data: rows[table], error: null }
      const query = {
        select: () => query,
        eq: () => query,
        in: () => query,
        maybeSingle: async () => answer,
        then: (done: (value: typeof answer) => unknown) => Promise.resolve(answer).then(done),
      }
      return query
    },
  }

  return { supabase: fake as unknown as Client, calls }
}

describe('starting a match', () => {
  test('takes a stake when play is not free', async () => {
    const { supabase } = client({ freePlay: false })
    expect(chargeEntry(supabase, 'space', 'battle')).rejects.toThrow(REACHED_A_PURSE)
  })

  test('takes nothing when it is', async () => {
    const { supabase } = client({ freePlay: true })
    await chargeEntry(supabase, 'space', 'battle')
  })

  test('takes nothing for a level with a one-time price, and writes no receipt', async () => {
    const { supabase, calls } = client({ freePlay: true, priceOnce: 50 })
    await chargeEntry(supabase, 'space', 'battle')
    expect(calls).not.toContain('xp_purchases')
  })

  // Otherwise switching free play off would charge a match already running.
  test('spends the claim even when it is free', async () => {
    const { supabase, calls } = client({ freePlay: true })
    await chargeEntry(supabase, 'space', 'battle')
    expect(calls).toContain('battle_payout_claim')
  })
})

describe('walking into a room', () => {
  const room = { id: 'room', name: 'A room', doorPrice: 5 }
  const visitor = { id: 'player', ownsSpace: false }

  test('a game is free where play is free', async () => {
    const { supabase } = client({ freePlay: true })
    const toll = await takeToll(supabase, 'space', { ...room, isGame: true }, visitor)
    expect(toll).toEqual({ ok: true, charged: 0 })
  })

  test('a game takes its toll where it is not', async () => {
    const { supabase } = client({ freePlay: false })
    expect(takeToll(supabase, 'space', { ...room, isGame: true }, visitor)).rejects.toThrow(
      REACHED_A_PURSE,
    )
  })

  test('an ordinary room keeps its toll either way', async () => {
    const { supabase } = client({ freePlay: true })
    expect(takeToll(supabase, 'space', { ...room, isGame: false }, visitor)).rejects.toThrow(
      REACHED_A_PURSE,
    )
  })
})
