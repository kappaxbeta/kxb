import { useState, type ReactNode } from 'react'
import { t } from '../german'
import { SAYINGS, spaced } from '../net'
import type { Desk, Desktop } from './desk'
import styles from './friends.module.css'
import goods from './goods.module.css'
import { Window } from './window'

/** What the page this is played on knows about invitations. */
export interface InviteProps {
  linkTo?: (code: string) => string
  /** Draws an address as something a phone can scan. */
  scan?: (link: string) => ReactNode
  /** The one somebody came in with. */
  visit?: string
}

/** Letting friends in, and going to see them. */
export function Friends({ desk, desktop, linkTo, scan, visit }: { desk: Desk; desktop: Desktop } & InviteProps) {
  const [typed, setTyped] = useState(visit ?? '')
  const [called, setCalled] = useState('')
  const { company } = desktop
  const { known, pass, busy, trouble, code, host, names } = company
  const guests = names.length > 0 ? names.join(', ') : t('Nobody yet.')
  return (
    <Window title={t('friends.exe')} onClose={() => desk.panel('friends')} className={goods.panel}>
      {trouble && (
        <p className={styles.trouble} role="alert">
          {trouble}
        </p>
      )}
      {host ? (
        <>
          <p className={goods.say}>{t('You are visiting {host}. Walk about, sit down, dance. What is here belongs to them, so it stays where it is.', { host })}</p>
          {names.length > 0 && <p className={goods.say}>{t('Also here: {names}', { names: guests })}</p>}
          <button type="button" className={goods.button} onClick={() => desk.visits.leave()}>
            {t('GO HOME')}
          </button>
        </>
      ) : known === false && !pass ? (
        <p className={goods.say}>{t('Sign in to kxb to have visitors, or to be one. Everything else here works without an account.')}</p>
      ) : (
        <>
          {!pass && (
            <>
              <h3 className={styles.head}>{t('Your gate')}</h3>
              {code ? (
                <>
                  <div className={styles.open}>
                    {linkTo && scan && <div className={styles.scan}>{scan(linkTo(code))}</div>}
                    <div>
                      <p className={goods.say}>{linkTo && scan ? t('Open. Let a friend scan this, or send it to them. They need no account, and can come in while you are playing.') : t('Open. Whoever has this can come in while you are playing.')}</p>
                      <p className={styles.code}>{spaced(code)}</p>
                    </div>
                  </div>
                  <div className={styles.row}>
                    <Copy text={linkTo ? linkTo(code) : spaced(code)} label={linkTo ? t('COPY THE LINK') : t('COPY THE CODE')} />
                    <button type="button" className={goods.button} onClick={() => desk.visits.close()}>
                      {t('CLOSE THE GATE')}
                    </button>
                  </div>
                  <p className={goods.say}>{t('Here now: {names}', { names: guests })}</p>
            </>
          ) : (
            <>
              <p className={goods.say}>{t('Closed. Open it to get an invitation for up to seven friends. They can look round and dance, and cannot change anything.')}</p>
              <button type="button" className={goods.button} disabled={busy !== null || known === null} onClick={() => void desk.visits.invite()}>
                {busy === 'OPENING THE GATE' ? t('OPENING…') : t('OPEN THE GATE')}
              </button>
            </>
          )}
            </>
          )}
          <h3 className={styles.head}>{t('Visit a friend')}</h3>
          {pass && <p className={goods.say}>{t('You do not need an account to visit. Say what they should call you, and go. To have visitors of your own, sign in to kxb.')}</p>}
          <form
            className={styles.row}
            onSubmit={(event) => {
              event.preventDefault()
              void desk.visits.visit(typed, called.trim() || 'A stranger')
            }}
          >
            {pass && <input className="font-pixel" value={called} maxLength={20} placeholder={t('Your name')} aria-label={t('Your name')} autoComplete="off" onChange={(event) => setCalled(event.target.value)} />}
            <input className="font-pixel" value={typed} placeholder={t('Their code or link')} aria-label={t('Their code or link')} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(event) => setTyped(event.target.value)} />
            <button type="submit" className={goods.button} disabled={busy !== null || !typed.trim()}>
              {busy === 'ON THE WAY' ? t('ON THE WAY…') : t('GO')}
            </button>
          </form>
        </>
      )}
    </Window>
  )
}

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState<'yes' | 'no' | null>(null)
  return (
    <button
      type="button"
      className={goods.button}
      onClick={() =>
        void navigator.clipboard.writeText(text).then(
          () => setDone('yes'),
          () => setDone('no'),
        )
      }
    >
      {done === 'yes' ? t('COPIED') : done === 'no' ? t('COPY IT BY HAND') : label}
    </button>
  )
}

/** The few things that can be said to somebody. */
export function Sayings({ desk }: { desk: Desk }) {
  return (
    <div className={styles.sayings} role="group" aria-label={t('Say something')}>
      {SAYINGS.map((text, index) => (
        <button key={text} type="button" className={goods.button} onClick={() => desk.visits.say(index)}>
          {t.any(text)}
        </button>
      ))}
    </div>
  )
}
