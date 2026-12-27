import { useState } from 'react'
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
      <section className={styles.who} aria-label="Who are you" data-who>
        <div className={styles.kinds}>
          {(Object.keys(CRITTERS) as Kind[]).map((kind) => (
            <button key={kind} type="button" aria-pressed={me.kind === kind} onClick={() => desk.wear(kind, '')}>
              {kind.toUpperCase()}
            </button>
          ))}
        </div>
        <p>{CRITTERS[me.kind].line}</p>
        <div className={styles.colours} role="group" aria-label="Colour">
          {COLOURS[me.kind].map(({ id, name, dot }) => (
            <button key={name} type="button" aria-label={name} title={name} aria-pressed={me.colour === id} style={{ background: dot }} onClick={() => desk.wear(me.kind, id)} />
          ))}
        </div>
        <div className={styles.go}>
          <button type="button" className={styles.start} data-pad-first disabled={!ready} onClick={() => desk.start(!desktop.before, visit)}>
            {!ready ? 'LOADING' : visit ? 'VISIT YOUR FRIEND' : desktop.before ? 'COME HOME' : 'MOVE IN'}
          </button>
          {desktop.before && !visit && (
            <button type="button" className={styles.fresh} onBlur={() => setSure(false)} onClick={() => (sure ? desk.start(true) : setSure(true))}>
              {sure ? 'REALLY? THE OLD ONE GOES' : 'NEW VILLAGE'}
            </button>
          )}
        </div>
      </section>
    </Box>
  )
}
