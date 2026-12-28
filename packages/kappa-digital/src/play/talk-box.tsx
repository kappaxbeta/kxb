import { useState } from 'react'
import { t } from '../german'
import { NAMES, nameOf, wishText } from '../village'
import { voiceOf } from './chats'
import type { Desk, Desktop, Talk } from './desk'
import goods from './goods.module.css'
import styles from './hud.module.css'
import { PocketGrid } from './tile'
import { Window } from './window'

/** A chat: what they say, what can be said back, what they would like, and what you might give them. */
export function TalkBox({ desk, desktop, talk }: { desk: Desk; desktop: Desktop; talk: Talk }) {
  const [giving, setGiving] = useState(false)
  const { who, line, answers, wish } = talk
  const { village } = desktop
  const some = Object.keys(village.pockets).length > 0
  if (giving)
    return (
      <Window
        title={t('a present for {name}', { name: NAMES[who].toLowerCase() })}
        onClose={() => setGiving(false)}
        className={goods.panel}
        foot={<span className={goods.hint}>{t('Furniture is put on show in their house. They will write to thank you.')}</span>}
      >
        <PocketGrid
          gifts
          desk={desk}
          village={village}
          onPick={(item) => {
            desk.mail.hand(item)
            setGiving(false)
          }}
        />
      </Window>
    )
  return (
    <Window
      title={`${NAMES[who].toLowerCase()}.chat`}
      onClose={() => desk.panel('talk')}
      className={styles.talk}
      foot={
        <>
          {wish && (
            <button type="button" className={goods.button} disabled={!talk.granted} onClick={() => desk.grant()}>
              {'bring' in wish ? t('HAND OVER') : t('LOOK, IT IS DONE')}
            </button>
          )}
          <button type="button" className={goods.button} disabled={!some} onClick={() => setGiving(true)}>
            {t('GIVE A PRESENT')}
          </button>
          <button type="button" className={goods.button} onClick={() => desk.duels.fight(who)}>
            {t('CARD FIGHT')}
          </button>
          {answers.length === 0 && (
            <button type="button" className={goods.button} onClick={() => desk.more()}>
              {t('GO ON')}
            </button>
          )}
          <button type="button" className={goods.button} onClick={() => desk.panel('talk')}>
            {t('BYE')}
          </button>
        </>
      }
    >
      <p className={styles.line} aria-live="polite">
        {line}
      </p>
      {answers.length > 0 && (
        <div className={styles.answers}>
          {answers.map(([say], index) => (
            <button key={say} type="button" onClick={() => desk.answer(index)}>
              <kbd>{index + 1}</kbd> {say}
            </button>
          ))}
        </div>
      )}
      {wish && (
        <p className={styles.wish}>
          {voiceOf(who).wish} <b>{wishText(wish)}</b> <span>{wish.gift ? t('for {n} bits and a {gift}', { n: wish.bits, gift: nameOf(wish.gift) }) : t('for {n} bits', { n: wish.bits })}</span>
        </p>
      )}
    </Window>
  )
}
