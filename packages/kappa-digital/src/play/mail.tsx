import { useState } from 'react'
import { t } from '../german'
import { LONGEST, NAMES, nameOf, neighbours, PAPERS, unread, WRAPS, writing, type Letter } from '../village'
import type { Desk, Desktop } from './desk'
import goods from './goods.module.css'
import styles from './mail.module.css'
import { Picture, PocketGrid, pictureOf } from './tile'
import { Window } from './window'

/** Letters: the ones that came, and the one being written. */
export function Mail({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const [side, setSide] = useState<'inbox' | 'write'>('inbox')
  const [choosing, setChoosing] = useState(false)
  const { village, letter } = desktop
  const open = village.mail.find((one) => one.id === letter)
  if (open)
    return (
      <Reading
        desk={desk}
        desktop={desktop}
        letter={open}
        onReply={() => {
          desk.mail.reply(open.from)
          setSide('write')
        }}
      />
    )
  if (choosing)
    return (
      <Window title={t('put in a present')} onClose={() => setChoosing(false)} className={goods.panel}>
        <PocketGrid
          gifts
          desk={desk}
          village={village}
          onPick={(gift) => {
            desk.mail.draft({ gift })
            setChoosing(false)
          }}
        />
      </Window>
    )
  const news = unread(village)
  return (
    <Window title={t('mail.exe')} onClose={() => desk.panel('mail')} className={goods.panel} foot={side === 'write' && <Sending desk={desk} desktop={desktop} />}>
      <div className={goods.tabs} role="tablist">
        <button type="button" role="tab" aria-selected={side === 'inbox'} className={goods.tab} onClick={() => setSide('inbox')}>
          {news > 0 ? t('LETTERS ({n} NEW)', { n: news }) : t('LETTERS')}
        </button>
        <button type="button" role="tab" aria-selected={side === 'write'} className={goods.tab} onClick={() => setSide('write')}>
          {t('WRITE ONE')}
        </button>
      </div>
      {side === 'inbox' ? <Inbox desk={desk} desktop={desktop} /> : <Writing desk={desk} desktop={desktop} onGift={() => setChoosing(true)} />}
    </Window>
  )
}

function Inbox({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { mail, sent } = desktop.village
  if (mail.length === 0) return <p className={goods.say}>{sent.length > 0 ? t('Nothing yet. Somebody is chewing on a pencil.') : t('Empty, apart from a very small echo. Write to somebody, and they will write back.')}</p>
  return (
    <ul className={styles.inbox}>
      {[...mail].reverse().map((one) => (
        <li key={one.id}>
          <button type="button" data-new={!one.read || undefined} onClick={() => desk.mail.open(one.id)}>
            <b>{NAMES[one.from]}</b>
            <span>{one.text.split('\n\n')[1] ?? one.text}</span>
            {one.gift && <Picture src={desk.theatre?.icons.parcel(one.wrap) ?? ''} />}
          </button>
        </li>
      ))}
    </ul>
  )
}

function Reading({ desk, desktop, letter, onReply }: { desk: Desk; desktop: Desktop; letter: Letter; onReply: () => void }) {
  const { found } = desktop
  return (
    <Window
      title={t('from {name}', { name: NAMES[letter.from].toLowerCase() })}
      onClose={() => desk.mail.open(null)}
      className={goods.panel}
      foot={
        <>
          <button type="button" className={goods.button} onClick={onReply}>
            {t('WRITE BACK')}
          </button>
          <button type="button" className={goods.button} onClick={() => desk.mail.tear(letter.id)}>
            {t('THROW AWAY')}
          </button>
        </>
      }
    >
      <div className={styles.sheet} data-paper={PAPERS[letter.paper]}>
        {letter.text.split('\n\n').map((part, index) => (
          <p key={index}>{part}</p>
        ))}
      </div>
      {letter.gift && (
        <button type="button" className={styles.parcel} onClick={() => desk.mail.unwrap(letter.id)}>
          <Picture src={desk.theatre?.icons.parcel(letter.wrap) ?? ''} />
          {t('OPEN THE PRESENT')}
        </button>
      )}
      {found && (
        <p className={styles.found} role="status">
          <Picture src={pictureOf(desk, found)} />
          {t('{item}! It is in your pockets.', { item: nameOf(found) })}
        </p>
      )}
    </Window>
  )
}

function Writing({ desk, desktop, onGift }: { desk: Desk; desktop: Desktop; onGift: () => void }) {
  const { draft, village } = desktop
  const some = Object.keys(village.pockets).length > 0
  return (
    <div className={styles.write}>
      <div className={goods.tabs} role="group" aria-label={t('To')}>
        {neighbours(village.me.kind).map((who) => (
          <button key={who} type="button" aria-pressed={draft.to === who} className={goods.tab} onClick={() => desk.mail.draft({ to: who })}>
            {NAMES[who].toUpperCase()}
          </button>
        ))}
      </div>
      <textarea
        className={`${styles.sheet} font-pixel`}
        data-paper={PAPERS[draft.paper]}
        aria-label={t('Letter to {name}', { name: NAMES[draft.to] })}
        placeholder={t('Dear {name},', { name: NAMES[draft.to] })}
        maxLength={LONGEST}
        rows={5}
        value={draft.text}
        onChange={(event) => desk.mail.draft({ text: event.target.value })}
      />
      <div className={styles.choices}>
        <div role="group" aria-label={t('Paper')} className={styles.papers}>
          {PAPERS.map((name, index) => (
            <button key={name} type="button" aria-label={t('{name} paper', { name: t.any(name) })} title={t.any(name)} aria-pressed={draft.paper === index} className={styles.swatch} data-paper={name} onClick={() => desk.mail.draft({ paper: index })} />
          ))}
        </div>
        <span>{t('{n} left', { n: LONGEST - draft.text.length })}</span>
      </div>
      {draft.gift ? (
        <div className={styles.gift}>
          <Picture src={pictureOf(desk, draft.gift)} />
          <span>{t('{item}, wrapped in {wrap}', { item: nameOf(draft.gift), wrap: t.any(WRAPS[draft.wrap].name) })}</span>
          <div role="group" aria-label={t('Wrapping')} className={styles.papers}>
            {WRAPS.map(({ name, paper, ribbon }, index) => (
              <button
                key={name} type="button" aria-label={t('{name} wrapping', { name: t.any(name) })} title={t.any(name)} aria-pressed={draft.wrap === index} className={styles.swatch}
                style={{ background: `linear-gradient(90deg, ${paper} 38%, ${ribbon} 38% 62%, ${paper} 62%)` }} onClick={() => desk.mail.draft({ wrap: index })}
              />
            ))}
          </div>
          <button type="button" className={goods.button} onClick={() => desk.mail.draft({ gift: null })}>
            {t('TAKE OUT')}
          </button>
        </div>
      ) : (
        <button type="button" className={goods.button} disabled={!some} onClick={onGift}>
          {t('PUT IN A PRESENT')}
        </button>
      )}
    </div>
  )
}

function Sending({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { draft, village } = desktop
  const busy = writing(village, draft.to)
  const blank = !draft.text.trim() && !draft.gift
  return (
    <>
      <span className={goods.hint}>{busy ? t('{name} is still writing back to your last one.', { name: NAMES[draft.to] }) : t('Letters go to your neighbours in the village, and nowhere else.')}</span>
      <button type="button" className={goods.button} disabled={busy || blank} onClick={() => desk.mail.send()}>
        {t('SEND')}
      </button>
    </>
  )
}
