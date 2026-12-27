import { useState } from 'react'
import { COLOURS, CRITTERS, fileOf, type Critter } from '../village'
import type { Desk, Desktop } from './desk'
import styles from './cover.module.css'

const NAMES: Record<Critter, string> = { kappa: 'Kappa', turtle: 'Turtle', butterfly: 'Butterfly' }
const face = (kind: Critter, colour: string) => `/xp/thumbs/critters/${fileOf(kind, colour)}.webp`

/**
 * The first screen: who to be, or straight back to the village that is
 * already yours. The village itself is behind it, with whoever is being tried
 * on standing in it, so choosing a colour is looking at one.
 */
export function Cover({ desktop, desk }: { desktop: Desktop; desk: Desk }) {
  const { pick, found, ready, looking } = desktop
  /** Somebody with a village who has asked for another. */
  const [fresh, setFresh] = useState(false)
  const choosing = !found || fresh
  const start = (anew: boolean) => {
    setFresh(anew)
    desk.consider(anew)
  }

  return (
    <div className={styles.cover}>
      <div className={styles.card}>
        <h1 className={styles.title}>
          <span>Kappa</span> Paradise
        </h1>
        <p className={styles.line}>A little village of your own. Plant it, furnish it, sit down in it.</p>

        {looking ? (
          <p className={styles.wait} role="status">
            Looking for your village…
          </p>
        ) : choosing ? (
          <>
            <div className={styles.kinds} role="radiogroup" aria-label="Who will you be?">
              {CRITTERS.map((kind) => (
                <button key={kind} type="button" role="radio" aria-checked={pick.kind === kind} className={styles.kind} onClick={() => desk.choose(kind, COLOURS[kind].includes(pick.colour) ? pick.colour : '')}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small thumbnail the site already keeps, in a package that does not know about Next */}
                  <img src={face(kind, '')} alt="" draggable={false} />
                  {NAMES[kind]}
                </button>
              ))}
            </div>
            <div className={styles.colours} role="radiogroup" aria-label="Colour">
              {COLOURS[pick.kind].map((colour) => (
                <button key={colour} type="button" role="radio" aria-checked={pick.colour === colour} aria-label={colour || 'Original'} className={styles.colour} onClick={() => desk.choose(pick.kind, colour)}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- likewise */}
                  <img src={face(pick.kind, colour)} alt="" draggable={false} />
                </button>
              ))}
            </div>
            <button type="button" className={styles.go} data-pad-first disabled={!ready} onClick={() => desk.moveIn()}>
              {ready ? 'Move in' : 'Unpacking the village…'}
            </button>
            {found && (
              <p className={styles.note}>
                A new village takes the place of the one you have.{' '}
                <button type="button" className={styles.link} onClick={() => start(false)}>
                  Keep mine
                </button>
              </p>
            )}
          </>
        ) : (
          <>
            <button type="button" className={styles.go} data-pad-first disabled={!ready} onClick={() => desk.comeBack()}>
              {ready ? 'Back to your village' : 'Unpacking the village…'}
              <small>
                Day {found.day} · {found.shells} shells
              </small>
            </button>
            <button type="button" className={styles.link} onClick={() => start(true)}>
              Start a new one
            </button>
          </>
        )}
      </div>
    </div>
  )
}
