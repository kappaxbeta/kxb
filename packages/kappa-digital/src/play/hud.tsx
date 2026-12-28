import { useEffect } from 'react'
import { t } from '../german'
import { BARS, nameOf, unread } from '../village'
import type { Desk, Desktop } from './desk'
import { DareBox } from './duel/dare-box'
import { DuelTable } from './duel/duel-table'
import { Friends, Sayings, type InviteProps } from './friends'
import { Pockets, ShapeBox, Shop } from './goods'
import { HomePlan } from './home-plan'
import styles from './hud.module.css'
import { Lab } from './lab'
import { Mail } from './mail'
import { Menu } from './menu'
import { Robot } from './robot'
import { TalkBox } from './talk-box'
import { Tray } from './tray'

/** Everything over the picture while somebody plays. */
export function Hud({ desk, desktop, linkTo, scan, visit }: { desk: Desk; desktop: Desktop } & InviteProps) {
  const { village, panel, held, deeds, hand, talk, toast, resting, company, hazy, bout, dare } = desktop
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => desk.hush(toast.id), Math.max(3600, toast.text.length * 62))
    return () => window.clearTimeout(timer)
  }, [toast, desk])
  const news = unread(village)
  // With a window open the buttons underneath would only be pressed by accident.
  const free = !held && (panel === null || panel === 'lab' || panel === 'stash')
  if (bout)
    return (
      <div className={`${styles.hud} font-pixel`}>
        <DuelTable desk={desk} bout={bout} />
      </div>
    )
  return (
    <div className={`${styles.hud} font-pixel`}>
      <div className={styles.status}>
        {company.host === null ? (
          <button type="button" className={styles.bits} onClick={() => desk.money()} aria-label={t('{n} bits. How do I get more?', { n: village.bits })}>
            {t('{n} bits', { n: village.bits })} <i aria-hidden="true">?</i>
          </button>
        ) : (
          <span className={styles.bits}>{t('AT {host}’S', { host: company.host.toUpperCase() })}</span>
        )}
        <Signal bars={desktop.bars} />
      </div>
      <button type="button" className={`${styles.key} ${styles.menu}`} onClick={() => desk.panel('menu')} aria-expanded={panel === 'menu'}>
        {t('MENU')}
      </button>

      {!held && (
        <div className={styles.side}>
          {hazy && (
            <button type="button" className={`${styles.key} ${styles.water}`} onClick={() => desk.haze.water()}>
              {t('DRINK WATER')}
            </button>
          )}
          {free && (company.host !== null || company.names.length > 0) && (
            <button type="button" className={styles.key} onClick={() => desk.panel('say')}>
              {t('SAY')}
            </button>
          )}
          {free && <Tray desk={desk} desktop={desktop} />}
        </div>
      )}

      <div className={styles.toast} role="status">
        {toast && <span key={toast.id}>{toast.text}</span>}
      </div>

      {free && (
        <>
          {panel !== 'lab' && (
            <div className={styles.left}>
              {company.host === null && (
                <>
                  <button type="button" className={styles.key} onClick={() => desk.panel('pockets')}>
                    {t('POCKETS')} <kbd>I</kbd>
                  </button>
                  <button type="button" className={styles.key} onClick={() => desk.panel('lab')}>
                    {t('SHAPES')} <kbd>B</kbd>
                  </button>
                  <button type="button" className={styles.key} data-news={news > 0 || undefined} onClick={() => desk.panel('mail')}>
                    {news > 0 ? t('MAIL ({n})', { n: news }) : t('MAIL')} <kbd>L</kbd>
                  </button>
                </>
              )}
              <button type="button" className={styles.key} data-news={company.host !== null || company.code !== null || undefined} onClick={() => desk.panel('friends')}>
                {company.host !== null ? t('GO HOME') : t('FRIENDS')} <kbd>O</kbd>
              </button>
            </div>
          )}
          <div className={styles.deeds} data-lab={panel === 'lab' || undefined}>
            {hand && (
              <button type="button" className={styles.hand} onClick={() => desk.take(null)} aria-label={t('Put {item} back in your pocket', { item: nameOf(hand) })}>
                {nameOf(hand)} ×{village.pockets[hand] ?? 0} <span aria-hidden="true">×</span>
              </button>
            )}
            {deeds.map((deed, index) => (
              <button key={`${deed.does}${index}`} type="button" className={index === 0 ? styles.first : styles.key} onClick={() => desk.press(index)}>
                {deed.label} {index < 2 && <kbd>{index === 0 ? 'E' : 'F'}</kbd>}
                {index === 2 && deed.does === 'turn' && <kbd>R</kbd>}
              </button>
            ))}
          </div>
          {panel !== 'lab' && (
            <div className={styles.right}>
              <button type="button" className={styles.key} aria-pressed={resting} onClick={() => desk.lay('sit')}>
                {t('SIT')} <kbd>Z</kbd>
              </button>
              <button type="button" className={styles.key} onClick={() => desk.lay('lie')}>
                {t('LIE')} <kbd>X</kbd>
              </button>
              <button type="button" className={styles.key} onClick={() => desk.boogie()}>
                {t('DANCE')} <kbd>C</kbd>
              </button>
              <button type="button" className={styles.key} onPointerDown={() => desk.jump()}>
                {t('JUMP')} <kbd>{t('SPACE')}</kbd>
              </button>
            </div>
          )}
        </>
      )}

      {panel === 'pockets' && <Pockets desk={desk} desktop={desktop} />}
      {panel === 'shop' && <Shop desk={desk} desktop={desktop} />}
      {panel === 'lab' && (held ? <Lab desk={desk} desktop={desktop} shape={held} /> : <ShapeBox desk={desk} desktop={desktop} />)}
      {panel === 'menu' && <Menu desk={desk} desktop={desktop} />}
      {panel === 'talk' && talk && <TalkBox desk={desk} desktop={desktop} talk={talk} />}
      {panel === 'mail' && <Mail desk={desk} desktop={desktop} />}
      {panel === 'friends' && <Friends desk={desk} desktop={desktop} linkTo={linkTo} scan={scan} visit={visit} />}
      {panel === 'say' && <Sayings desk={desk} />}
      {panel === 'robot' && <Robot desk={desk} desktop={desktop} />}
      {dare && <DareBox desk={desk} dare={dare} />}
      {panel === 'build' && <HomePlan desk={desk} desktop={desktop} />}
    </div>
  )
}

function Signal({ bars }: { bars: number }) {
  return (
    <span className={styles.signal} role="img" aria-label={t('Signal {n} of 5', { n: bars })}>
      {BARS.map((_, index) => (
        <i key={index} data-on={index < bars || undefined} style={{ height: `${30 + index * 17}%` }} />
      ))}
    </span>
  )
}
