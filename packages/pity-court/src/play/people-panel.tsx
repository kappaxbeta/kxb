import { useEffect, useRef } from 'react'
import { Face } from '../art/face'
import { Button } from './button'
import type { Clerk } from './clerk'
import styles from './people-panel.module.css'
import type { View } from './view'

/**
 * Everybody, their points, and the way not to read somebody. Hiding is only on
 * this screen: the others are not told, and neither is whoever is hidden.
 */
export function PeoplePanel({ view, clerk, onClose }: { view: View; clerk: Clerk; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => box.current?.showModal(), [])
  const people = [...view.people].sort((one, other) => other.score - one.score)
  return (
    <dialog ref={box} className={`${styles.panel} font-pixel`} aria-label="People" onClose={onClose} onClick={(event) => event.target === box.current && box.current?.close()}>
      <div className={styles.inside}>
        <h2>PEOPLE</h2>
        <ul>
          {people.map((one) => (
            <li key={one.id}>
              <Face seat={one.seat} mood={one.here ? 'calm' : 'gone'} />
              <span className={styles.name}>
                <b>{one.me ? 'YOU' : one.name}</b>
                <small>
                  {one.score} {one.score === 1 ? 'POINT' : 'POINTS'}
                  {one.here ? (one.seated ? '' : ' · WATCHING') : ' · GONE'}
                </small>
              </span>
              {!one.me && (
                <Button aria-pressed={one.hidden} onClick={() => clerk.hide(one.id)}>
                  {one.hidden ? 'SHOW AGAIN' : 'HIDE EXCUSES'}
                </Button>
              )}
            </li>
          ))}
        </ul>
        <p>Hiding somebody is only for you. They are not told.</p>
        <Button kind="big" onClick={() => box.current?.close()}>
          BACK TO COURT
        </Button>
      </div>
    </dialog>
  )
}
