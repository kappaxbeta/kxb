/**
 * Saved games: whole states a player keeps, names, comes back to and deletes.
 *
 * ---------------------------------------------------------------------------
 * Not `XpPersistence`, and the difference is who is choosing
 * ---------------------------------------------------------------------------
 * `get` and `put` are the level remembering something behind the player's back:
 * one value under a key, last write wins, and nobody picks it from a list. A
 * save is the opposite. There are several, each has a name and a date, a person
 * decides which one to open, and writing over a newer one is a mistake worth
 * refusing. Keyed by *game* rather than by project, so a game that ships with
 * the platform and has no project row can keep them too.
 *
 * ---------------------------------------------------------------------------
 * What is in one is the game's business
 * ---------------------------------------------------------------------------
 * `data` is whatever JSON the game hands over and `unknown` when it comes back.
 * Check it before using it: a save may be older than the code reading it, or
 * have been written by somebody else it is shared with.
 */
export interface XpSaveInfo {
  id: string
  name: string
  /** One line the game writes about where things stood. */
  note: string
  /** Goes up by one with every write. Hand it back when writing again. */
  version: number
  /** ISO time of the last write, by the host's clock. */
  savedAt: string
  /** Whether this player made it. Only whoever made it can delete it for everybody. */
  owned: boolean
  /** Which chair this player has in it; whoever made it has chair 0. */
  seat: number
  /** Everybody who can open it, in chair order. */
  players: { name: string; seat: number; you: boolean }[]
}

export interface XpSaveWrite {
  /** The save to write over. Absent makes a new one. */
  id?: string
  /** The version this was played on from. An older one than the host has is refused. */
  version?: number
  name: string
  note?: string
  data: unknown
}

export interface XpSaves {
  /**
   * Where they are kept, for telling the player: with their account, so on any
   * device, or only in this browser.
   */
  kept(): Promise<'account' | 'browser'>
  /** This player's own and the ones shared with them, newest first. */
  list(): Promise<XpSaveInfo[]>
  load(id: string): Promise<{ info: XpSaveInfo; data: unknown }>
  /** Throws `SaveStale` when somebody has written a newer version meanwhile. */
  save(write: XpSaveWrite): Promise<XpSaveInfo>
  /** Deletes a save this player made; for a shared one somebody else made, gives up the chair. */
  remove(id: string): Promise<void>
  /**
   * A code that lets another player open this save, in the next free chair.
   * Offered only by a host whose saves another machine can reach.
   */
  share?(id: string): Promise<string>
  join?(code: string): Promise<XpSaveInfo>
}

/** Somebody else wrote this save since it was opened. Load it again, or keep yours under a new name. */
export class SaveStale extends Error {
  constructor(message = 'This save was changed somewhere else meanwhile.') {
    super(message)
    this.name = 'SaveStale'
  }
}

/** A shelf several memory hosts can share, the way they share a network. */
export interface MemoryShelf {
  saves: Map<string, { name: string; note: string; version: number; savedAt: string; data: string; code: string | null; seats: { id: string; name: string }[] }>
  next: number
}
export const memoryShelf = (): MemoryShelf => ({ saves: new Map(), next: 1 })

/** Saves in a `Map`: for tests, and proof that the port is not one database wearing an interface. */
export function memorySaves(player: { id: string; name: string }, shelf: MemoryShelf = memoryShelf(), chairs = 2): XpSaves {
  const info = (id: string): XpSaveInfo => {
    const save = shelf.saves.get(id)
    const seat = save?.seats.findIndex((one) => one.id === player.id) ?? -1
    if (!save || seat < 0) throw new Error('There is no such save.')
    return {
      id, name: save.name, note: save.note, version: save.version, savedAt: save.savedAt, owned: seat === 0, seat,
      players: save.seats.map((one, index) => ({ name: one.name, seat: index, you: one.id === player.id })),
    }
  }
  return {
    kept: async () => 'account',
    list: async () => [...shelf.saves].filter(([, save]) => save.seats.some((one) => one.id === player.id)).map(([id]) => info(id)).reverse(),
    // Through text and back, like any real host: a game must not be able to share an object with its own save.
    load: async (id) => ({ info: info(id), data: JSON.parse(shelf.saves.get(id)!.data) as unknown }),
    async save({ id, version, name, note = '', data }) {
      const key = id ?? `save-${shelf.next++}`
      const old = id ? (info(id), shelf.saves.get(id)!) : undefined
      if (old && old.version !== version) throw new SaveStale()
      shelf.saves.set(key, {
        name, note, version: (old?.version ?? 0) + 1, savedAt: new Date(0).toISOString(), data: JSON.stringify(data),
        code: old?.code ?? null, seats: old?.seats ?? [{ id: player.id, name: player.name }],
      })
      return info(key)
    },
    async remove(id) {
      if (info(id).owned) shelf.saves.delete(id)
      else shelf.saves.get(id)!.seats = shelf.saves.get(id)!.seats.filter((one) => one.id !== player.id)
    },
    async share(id) {
      if (!info(id).owned) throw new Error('Only whoever made a save can share it.')
      return (shelf.saves.get(id)!.code ??= `CODE${id.slice(5)}`)
    },
    async join(code) {
      const found = [...shelf.saves].find(([, save]) => save.code === code)
      if (!found) throw new Error('No save has that code.')
      const [id, save] = found
      if (!save.seats.some((one) => one.id === player.id)) {
        if (save.seats.length >= chairs) throw new Error('Every chair in that save is taken.')
        save.seats.push({ id: player.id, name: player.name })
      }
      return info(id)
    },
  }
}
