'use client'

import { SaveStale, type XpSaveInfo, type XpSaves } from '@kxb/xp/host'
import { createClient } from '@/lib/supabase/client'
import type { Json } from '@/lib/supabase/types'
import { t } from './german'

/**
 * Saves in `game_saves`: on any device the player signs in on, and open to a
 * second player who was given the code.
 *
 * Read with ordinary queries, because the policies already say who may; written
 * through the functions in 20270313000000, because their limits are about more
 * than one row. Their refusals arrive phrased for a person and are thrown as
 * they are.
 */
const COLUMNS = 'id, name, note, version, updated_at, owner_id, game_save_players (account_id, seat, name)'

type Row = {
  id: string
  name: string
  note: string
  version: number
  updated_at: string
  owner_id: string
  game_save_players: { account_id: string; seat: number; name: string }[]
}

export function accountSaves(game: string): XpSaves {
  const db = () => createClient()

  const me = async (): Promise<string> => {
    const { data } = await db().auth.getSession()
    if (!data.session) throw new Error(t('Sign in to keep saves with your account.'))
    return data.session.user.id
  }

  const info = (row: Row, mine: string): XpSaveInfo => ({
    id: row.id,
    name: row.name,
    note: row.note,
    version: row.version,
    savedAt: row.updated_at,
    owned: row.owner_id === mine,
    seat: row.game_save_players.find((one) => one.account_id === mine)?.seat ?? 0,
    players: [...row.game_save_players].sort((a, b) => a.seat - b.seat).map((one) => ({ name: one.name, seat: one.seat, you: one.account_id === mine })),
  })

  const read = async (id: string): Promise<XpSaveInfo> => {
    const mine = await me()
    const { data, error } = await db().from('game_saves').select(COLUMNS).eq('id', id).eq('game', game).maybeSingle()
    if (error) throw new Error(t('That save could not be read: {why}', { why: error.message }))
    if (!data) throw new Error(t('That save is gone.'))
    return info(data as unknown as Row, mine)
  }

  /** A function's answer: the save it was about, or its refusal thrown. */
  const settled = async (answer: Json, failed: { message: string } | null): Promise<XpSaveInfo> => {
    if (failed) throw new Error(t('The save did not get through: {why}', { why: failed.message }))
    const said = answer as { ok?: boolean; id?: string; why?: string; message?: string } | null
    if (said?.ok && said.id) return read(said.id)
    if (said?.why === 'stale') throw new SaveStale(said.message && t.any(said.message))
    throw new Error(t.any(said?.message ?? 'The save did not get through.'))
  }

  return {
    kept: async () => 'account',

    async list() {
      const mine = await me()
      // Without `data`: forty wars is several megabytes, and a list needs none of it.
      const { data, error } = await db().from('game_saves').select(COLUMNS).eq('game', game).order('updated_at', { ascending: false })
      if (error) throw new Error(t('Your saves could not be read: {why}', { why: error.message }))
      return (data as unknown as Row[]).map((row) => info(row, mine))
    },

    async load(id) {
      const mine = await me()
      const { data, error } = await db().from('game_saves').select(`${COLUMNS}, data`).eq('id', id).eq('game', game).maybeSingle()
      if (error) throw new Error(t('That save could not be read: {why}', { why: error.message }))
      if (!data) throw new Error(t('That save is gone.'))
      const row = data as unknown as Row & { data: unknown }
      return { info: info(row, mine), data: row.data }
    },

    async save({ id, version, name, note = '', data }) {
      const { data: answer, error } = await db().rpc('game_save_put', {
        p_game: game,
        p_name: name.trim().slice(0, 60) || t('Untitled'),
        p_note: note,
        p_data: data as Json,
        ...(id ? { p_id: id, p_version: version ?? 0 } : {}),
      })
      return settled(answer, error)
    },

    async remove(id) {
      const mine = await me()
      const { owned } = await read(id)
      const { error } = owned
        ? await db().from('game_saves').delete().eq('id', id)
        : await db().from('game_save_players').delete().eq('save_id', id).eq('account_id', mine)
      if (error) throw new Error(t('That save could not be deleted: {why}', { why: error.message }))
    },

    async share(id) {
      await me()
      const { data, error } = await db().rpc('game_save_share', { p_id: id })
      if (error) throw new Error(error.message)
      return data
    },

    async join(code) {
      await me()
      const { data, error } = await db().rpc('game_save_join', { p_game: game, p_code: code })
      return settled(data, error)
    },
  }
}
