import type { ComponentType } from 'react'
import type { Mood } from './feelings'
import { Bust, Palm, Vending } from './figures/mall'
import { Answerphone, Cursor, Dolphin } from './figures/plaza'
import { Cassette, Dialog, Sun } from './figures/summit'
import { INK } from './ink'

const FIGURES: Record<string, ComponentType<{ mood: Mood }>> = {
  palm: Palm,
  vending: Vending,
  bust: Bust,
  answerphone: Answerphone,
  dolphin: Dolphin,
  cursor: Cursor,
  cassette: Cassette,
  dialog: Dialog,
  sun: Sun,
}

/** A rival, by id, on 200 by 200. */
export function Figure({ id, mood, className }: { id: string; mood: Mood; className?: string }) {
  const Drawn = FIGURES[id]
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <g stroke={INK.line} strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" fill="none">
        <Drawn mood={mood} />
      </g>
    </svg>
  )
}
