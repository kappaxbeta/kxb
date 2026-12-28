import { useState } from 'react'
import { t } from '../german'
import { COLOURS, CRITTERS, type Kind } from '../village'
import { Box } from './box'
import styles from './cover.module.css'
import type { Desk, Desktop } from './desk'

/** The cover: the box, whoever you are sitting in front of it, and the one question that matters, which is what colour. */
export function Cover({ desk, desktop, visit }: { desk: Desk; desktop: Desktop; visit?: string }) {
  const [sure, setSure] = useState(false)
  const { me } = desktop.village
  const ready = desktop.screen === 'cover'
  return (
    <Box>
      <section className={styles.who} aria-label={t('Who are you')} data-who>
        <div className={styles.kinds}>
          {(Object.keys(CRITTERS) as Kind[]).map((kind) => (
            <button key={kind} type="button" aria-pressed={me.kind === kind} onClick={() => desk.wear(kind, '')}>
              {t.any(kind.toUpperCase())}
            </button>
          ))}
        </div>
        <p>{t.any(CRITTERS[me.kind].line)}</p>
        <div className={styles.colours} role="group" aria-label={t('Colour')}>
          {COLOURS[me.kind].map(({ id, name, dot }) => (
            <button key={name} type="button" aria-label={t.any(name)} title={t.any(name)} aria-pressed={me.colour === id} style={{ background: dot }} onClick={() => desk.wear(me.kind, id)} />
          ))}
        </div>
        <div className={styles.go}>
          <button type="button" className={styles.start} data-pad-first disabled={!ready} onClick={() => desk.start(!desktop.before, visit)}>
            {!ready ? t('LOADING') : visit ? t('VISIT YOUR FRIEND') : desktop.before ? t('COME HOME') : t('MOVE IN')}
          </button>
          {desktop.before && !visit && (
            <button type="button" className={styles.fresh} onBlur={() => setSure(false)} onClick={() => (sure ? desk.start(true) : setSure(true))}>
              {sure ? t('REALLY? THE OLD ONE GOES') : t('NEW VILLAGE')}
            </button>
          )}
        </div>
      </section>
    </Box>
  )
}
