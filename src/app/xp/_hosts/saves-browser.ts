'use client'

import { SaveStale, type XpSaveInfo, type XpSaves } from '@kxb/xp/host'
import { t } from './german'

/**
 * Saves for somebody nobody knows: in `localStorage`, on this machine only.
 *
 * One key for the list and one per save, so that opening the list does not
 * parse every war in it. No `share`: there is nobody else who could reach it.
 * Storage may be full or denied outright, and unlike a best score a lost save
 * is worth an error, so writing throws and only listing shrugs.
 */
type Entry = { id: string; name: string; note: string; version: number; savedAt: string }

export function browserSaves(game: string): XpSaves {
  const shelf = `saves:${game}`
  const place = (id: string) => `${shelf}:${id}`

  const entries = (): Entry[] => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(shelf) ?? '[]') as unknown
      return Array.isArray(raw) ? raw.filter((one): one is Entry => typeof one?.id === 'string' && typeof one.name === 'string' && typeof one.version === 'number') : []
    } catch {
      return []
    }
  }
  const info = (entry: Entry): XpSaveInfo => ({ ...entry, note: entry.note ?? '', owned: true, seat: 0, players: [{ name: t('You'), seat: 0, you: true }] })
  const find = (id: string): Entry => {
    const entry = entries().find((one) => one.id === id)
    if (!entry) throw new Error(t('That save is gone.'))
    return entry
  }

  return {
    kept: async () => 'browser',
    list: async () => entries().map(info),
    async load(id) {
      const entry = find(id)
      const raw = window.localStorage.getItem(place(id))
      if (raw === null) throw new Error(t('That save is gone.'))
      return { info: info(entry), data: JSON.parse(raw) as unknown }
    },
    async save({ id, version, name, note = '', data }) {
      const old = id ? find(id) : undefined
      if (old && old.version !== version) throw new SaveStale(t('This save was changed somewhere else meanwhile.'))
      const entry: Entry = { id: old?.id ?? crypto.randomUUID(), name: name.trim().slice(0, 60) || t('Untitled'), note: note.slice(0, 200), version: (old?.version ?? 0) + 1, savedAt: new Date().toISOString() }
      try {
        window.localStorage.setItem(place(entry.id), JSON.stringify(data))
        window.localStorage.setItem(shelf, JSON.stringify([entry, ...entries().filter((one) => one.id !== entry.id)]))
      } catch {
        throw new Error(t('This browser has no room for that save. Sign in to keep it with your account, or download it.'))
      }
      return info(entry)
    },
    async remove(id) {
      try {
        window.localStorage.setItem(shelf, JSON.stringify(entries().filter((one) => one.id !== id)))
        window.localStorage.removeItem(place(id))
      } catch {
        throw new Error(t('This browser would not let go of that save.'))
      }
    },
  }
}
