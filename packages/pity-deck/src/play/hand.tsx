import { useState } from 'react'
import { faceOf } from '../cards'
import { canPlay, worth } from '../rules'
import { Card } from './card'
import cards from './card.module.css'
import type { View } from './view'
import { t } from '../german'

/**
 * Your hand. A mouse clicks a card to play it. A thumb covers what it is
 * pressing, so there the first tap lifts a card up to be read and the second
 * plays it. Either can also throw one: drag it up and let go.
 */
interface Held {
  uid: number
  x: number
  y: number
  dx: number
  dy: number
}

/** Moved this far, a press is a drag. */
const DRAG = 9
/** Dragged up this far, letting go plays it. */
const THROW = 70

export function Hand({ view, desk }: { view: Pick<View, 'run' | 'busy'>; desk: { playCard(uid: number): void } }) {
  const { run, busy } = view
  const { hand } = run.fight
  const [lifted, setLifted] = useState<number | null>(null)
  const [held, setHeld] = useState<Held | null>(null)
  const now = { worth: (amount: Parameters<typeof worth>[1]) => worth(run, amount), hype: run.fight.you.hype }
  const play = (uid: number) => {
    setLifted(null)
    desk.playCard(uid)
  }

  return (
    <div className={cards.hand} role="group" aria-label={t('Your hand')} style={{ '--n': hand.length } as React.CSSProperties}>
      {hand.map((card, i) => {
        const face = faceOf(card.id)
        const mine = held?.uid === card.uid ? held : null
        const dragged = mine !== null && Math.hypot(mine.dx, mine.dy) > DRAG
        return (
          <button
            key={card.uid}
            type="button"
            className={cards.slot}
            data-pad-first
            data-lifted={lifted === card.uid || undefined}
            data-dragged={dragged || undefined}
            data-ready={(dragged && mine.dy < -THROW) || undefined}
            aria-disabled={busy || !canPlay(run, card.uid)}
            style={{ '--i': i, '--dx': `${dragged ? mine.dx : 0}px`, '--dy': `${dragged ? mine.dy : 0}px` } as React.CSSProperties}
            onPointerDown={(e) => {
              if (e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              setHeld({ uid: card.uid, x: e.clientX, y: e.clientY, dx: 0, dy: 0 })
            }}
            onPointerMove={(e) => {
              if (mine) setHeld({ ...mine, dx: e.clientX - mine.x, dy: e.clientY - mine.y })
            }}
            onPointerCancel={() => setHeld(null)}
            onPointerUp={(e) => {
              setHeld(null)
              if (!mine) return
              if (dragged) {
                if (mine.dy < -THROW) play(card.uid)
              } else if (e.pointerType === 'mouse' || lifted === card.uid) play(card.uid)
              else setLifted(card.uid)
            }}
            // A pointer has been dealt with above; no detail means it was the keyboard.
            onClick={(e) => {
              if (e.detail === 0) play(card.uid)
            }}
          >
            <Card face={face} now={now} dim={!canPlay(run, card.uid)} />
          </button>
        )
      })}
    </div>
  )
}
