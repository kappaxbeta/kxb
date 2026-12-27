// Not `icon.tsx`: anywhere under app/, Next takes that name for a route of its own.
/** An arcade stick and its two buttons: on the tab that opens the controls and on the sticker in Browse. */
export function PadIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="8" cy="5.6" r="3.1" fill="currentColor" />
      <path d="M8 8.7v5.8" />
      <path d="M4.6 14.5h14.8a1.8 1.8 0 0 1 1.8 1.6l.4 3a1.5 1.5 0 0 1-1.5 1.7H3.9a1.5 1.5 0 0 1-1.5-1.7l.4-3a1.8 1.8 0 0 1 1.8-1.6Z" />
      <path d="M12.7 14.3v-1.1a1 1 0 0 1 1-1h1.4a1 1 0 0 1 1 1v1.1M17.6 14.3v-1.1a1 1 0 0 1 1-1h.2a1 1 0 0 1 1 1v1.3" fill="currentColor" />
    </svg>
  )
}
