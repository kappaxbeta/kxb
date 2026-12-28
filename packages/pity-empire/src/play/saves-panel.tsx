'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { XpSaveInfo } from '@kxb/xp/host'
import { t } from '../german'
import type { Desk, Desktop } from './desk'
import { downloadGame, readFile } from './files'
import styles from './hud.module.css'
import { noted, titled } from './shelf'

/**
 * Every war this player has put down: open one, delete one, let somebody else
 * in, or move one about as a file. The same list on the cover and in a war.
 */
export function SavesPanel({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { save, code, saving, view, person } = desktop
  const playing = view.ui.screen === 'war'
  const [list, setList] = useState<XpSaveInfo[] | null>(null)
  const [kept, setKept] = useState<'account' | 'browser' | null>(null)
  const [trouble, setTrouble] = useState<string | null>(null)
  const [sure, setSure] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [typed, setTyped] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const { saves } = desk

  const look = useCallback(async () => {
    if (!saves) return setList([])
    try {
      const [where, all] = await Promise.all([saves.kept(), saves.list()])
      setKept(where)
      setList(all)
      setTrouble(null)
    } catch (error) {
      setList([])
      setTrouble(error instanceof Error ? t.any(error.message) : t('Your saves could not be read.'))
    }
  }, [saves])
  // Again whenever the war in hand was written: its row has a new date.
  const version = save ? `${save.id}:${save.version}` : ''
  useEffect(() => {
    const soon = window.setTimeout(() => void look(), 0)
    return () => window.clearTimeout(soon)
  }, [look, version])

  const remove = async (id: string) => {
    setSure(null)
    await desk.attempt(t('DELETING…'), async () => {
      await saves!.remove(id)
      desk.forget(id)
    })
    await look()
  }
  const upload = async (chosen: File | undefined) => {
    if (!chosen) return
    try {
      const { name: called, game } = await readFile(chosen)
      desk.upload(called, game)
    } catch (error) {
      setTrouble(error instanceof Error ? t.any(error.message) : t('That file could not be read.'))
    }
  }

  return (
    <div className={styles.saves}>
      {playing && (
        <>
          <form
            className={styles.saveNow}
            onSubmit={(event) => {
              event.preventDefault()
              void desk.keep(false, name.trim() ? name : undefined).then(() => setName(''))
            }}
          >
            <input value={name} maxLength={60} placeholder={save ? t('New name, or leave empty for “{name}”', { name: titled(save.name) }) : t('Name (optional)')} aria-label={t('Name of the save')} onChange={(event) => setName(event.target.value)} />
            <button type="submit" className={styles.main} disabled={saving || !saves}>
              {saving ? t('SAVING…') : name.trim() ? t('SAVE AS') : t('SAVE|the button')}
            </button>
          </form>
          {view.mode !== 'solo' && save && (
            <div className={styles.code}>
              {code ? (
                <>
                  <small>{t('The other player opens the game, picks LOAD and types')}</small>
                  <b>{code}</b>
                  <Copy text={code} />
                </>
              ) : save.owned && saves?.share ? (
                <button type="button" className={styles.plain} onClick={() => void desk.share()}>
                  {t('SHOW THE CODE FOR PLAYER TWO')}
                </button>
              ) : (
                <small>{t('{names} share this war.', { names: save.players.map((one) => (one.you ? t('You') : one.name)).join(t(' and ')) })}</small>
              )}
            </div>
          )}
        </>
      )}
      {!playing && saves?.join && person && (
        <form
          className={styles.saveNow}
          onSubmit={(event) => {
            event.preventDefault()
            if (typed.trim()) void desk.enter(typed)
          }}
        >
          <input value={typed} maxLength={16} placeholder={t('Code from a friend')} aria-label={t('Code from a friend')} autoCapitalize="characters" autoComplete="off" onChange={(event) => setTyped(event.target.value)} />
          <button type="submit" className={styles.main} disabled={!typed.trim() || view.ui.busy !== null}>
            {t('JOIN')}
          </button>
        </form>
      )}
      {trouble && (
        <p className={styles.note} role="alert">
          {trouble}
        </p>
      )}
      {list === null ? (
        <p className={styles.note} role="status">
          {t('Looking on the shelf…')}
        </p>
      ) : (
        <ul className={styles.shelf}>
          {list.length === 0 && !trouble && <li className={styles.note}>{t('Nothing saved yet.')}</li>}
          {list.map((one) => (
            <li key={one.id} data-now={one.id === save?.id || undefined}>
              <button type="button" className={styles.item} disabled={view.ui.busy !== null} onClick={() => void desk.load(one.id)}>
                <span className={styles.itemHead}>
                  <b>{titled(one.name)}</b>
                  <small>{ago(one.savedAt)}</small>
                </span>
                <span className={styles.does}>
                  {noted(one.note)}
                  {one.players.length > 1 && t(' · with {names}', { names: one.players.filter((player) => !player.you).map((player) => player.name).join(', ') })}
                </span>
              </button>
              {sure === one.id ? (
                <span className={styles.sure}>
                  {one.owned ? t('Delete it for good?') : t('Give up your chair in it?')}
                  <button type="button" onClick={() => void remove(one.id)}>
                    {t('YES')}
                  </button>
                  <button type="button" onClick={() => setSure(null)}>
                    {t('NO')}
                  </button>
                </span>
              ) : (
                <button type="button" className={styles.small} aria-label={t('Delete {name}', { name: titled(one.name) })} onClick={() => setSure(one.id)}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.pair}>
        {playing && (
          <button
            type="button"
            className={styles.plain}
            onClick={() => {
              const { name: called, game } = desk.current()
              downloadGame(game, called)
            }}
          >
            {t('DOWNLOAD')}
          </button>
        )}
        <button type="button" className={styles.plain} onClick={() => file.current?.click()}>
          {t('UPLOAD A FILE')}
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            void upload(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      {kept && <p className={styles.note}>{kept === 'account' ? t('Kept with your account, so they are on every device you sign in on.') : t('Kept in this browser only. Sign in to have them everywhere and to play with somebody.')}</p>}
    </div>
  )
}

function Copy({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={styles.small}
      onClick={() =>
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1800)
        })
      }
    >
      {copied ? t('COPIED') : t('COPY')}
    </button>
  )
}

function ago(when: string): string {
  const minutes = Math.floor((Date.now() - new Date(when).getTime()) / 60_000)
  if (!Number.isFinite(minutes) || minutes < 1) return t('just now')
  if (minutes < 60) return t('{n} min ago', { n: minutes })
  if (minutes < 48 * 60) return t('{n} h ago', { n: Math.floor(minutes / 60) })
  return t('{n} days ago', { n: Math.floor(minutes / 1440) })
}
