/** Everybody in the room, as a face. The colour is the chair, so it is the same on every screen. */
const COLOURS = ['#ff7ac6', '#5ce1ff', '#ffd84a', '#8dffb8', '#b79bff', '#ff9d5c', '#7fa8ff', '#ff8f8f'] as const
export const colourOf = (seat: number): string => COLOURS[seat % COLOURS.length]

export type Mood = 'calm' | 'done' | 'sad' | 'glad' | 'gone'
const MOUTHS: Record<Mood, string> = {
  calm: 'M13 27h14',
  done: 'M13 25q7 6 14 0',
  glad: 'M12 23q8 12 16 0z',
  sad: 'M13 29q7 -7 14 0',
  gone: 'M15 27h10',
}

export function Face({ seat, mood = 'calm', size = 40 }: { seat: number; mood?: Mood; size?: number }) {
  const ink = '#1a0b4d'
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" style={{ flex: 'none', opacity: mood === 'gone' ? 0.45 : 1 }}>
      <circle cx="20" cy="20" r="18" fill={colourOf(seat)} stroke="#fff" strokeWidth="2" />
      <path d="M6 14a16 16 0 0 1 12-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      {mood === 'gone' ? (
        <path d="M11 17h6M23 17h6" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="14" cy="17" r="2.6" fill={ink} />
          <circle cx="26" cy="17" r="2.6" fill={ink} />
        </>
      )}
      {mood === 'sad' && <path d="M28 21q4 6 0 8q-4 -2 0 -8" fill="#27b8ff" stroke="#fff" strokeWidth="1" />}
      <path d={MOUTHS[mood]} fill={mood === 'glad' ? ink : 'none'} stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
