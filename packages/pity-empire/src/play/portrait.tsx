import type { Speaker } from './talk'

/** Four faces, made of as few shapes as will still pull that expression. */
const FACES: Record<Speaker, React.ReactNode> = {
  steward: (
    <>
      <rect x="10" y="12" width="28" height="22" rx="3" fill="#27e8ff" />
      <rect x="14" y="16" width="20" height="11" fill="#12063a" />
      <circle cx="19" cy="21" r="3" fill="#ffd23d" />
      <circle cx="29" cy="21" r="3" fill="#ffd23d" />
      <path d="M18 30h12" stroke="#12063a" strokeWidth="2" />
      <path d="M8 44c2-8 30-8 32 0z" fill="#ff2fa0" />
      <path d="M20 38l4 3 4-3v6l-4-2-4 2z" fill="#fff" />
    </>
  ),
  chroma: (
    <>
      <path d="M8 46c2-10 30-10 32 0z" fill="#ff3da6" />
      <path d="M13 14h22v14c0 14-22 14-22 0z" fill="#ffd9c0" />
      <path d="M9 16C10 2 38 2 40 14L31 11 9 19z" fill="#8b5cff" />
      <path d="M14 21h8v4h-8zM26 21h8v4h-8zM22 22h4" fill="#12063a" stroke="#12063a" />
      <path d="M17 31q3-4 7 0 4-4 7 0-4 3-7 0-3 3-7 0" fill="#8b5cff" />
      <circle cx="34" cy="42" r="4" fill="#ffd23d" />
    </>
  ),
  static: (
    <>
      <path d="M6 47c4-12 32-12 36 0z" fill="#12063a" stroke="#ffc53d" strokeWidth="2" />
      <path d="M8 34C2 2 46 2 40 34l-6-4V16H14v14z" fill="#e8f0ff" />
      <path d="M14 14h20v14c0 12-20 12-20 0z" fill="#d8b8ff" />
      <path d="M16 20l7 2M32 20l-7 2" stroke="#12063a" strokeWidth="2" />
      <circle cx="20" cy="24" r="1.8" fill="#12063a" />
      <circle cx="28" cy="24" r="1.8" fill="#12063a" />
      <path d="M20 32h8" stroke="#ff2f6f" strokeWidth="2.4" />
    </>
  ),
  cassette: (
    <>
      <path d="M8 47c2-10 30-10 32 0z" fill="#9d6bff" />
      <rect x="8" y="14" width="32" height="24" rx="3" fill="#ff8a3d" />
      <rect x="12" y="18" width="24" height="10" rx="5" fill="#fff4e0" />
      <circle cx="18" cy="23" r="3.4" fill="#12063a" />
      <circle cx="30" cy="23" r="3.4" fill="#12063a" />
      <path d="M17 33q7 4 14 0" stroke="#12063a" strokeWidth="2.4" fill="none" />
      <path d="M12 14l-1-9 7 5 6-7 6 7 7-5-1 9z" fill="#ffd23d" />
    </>
  ),
}

export function Portrait({ who, size = 52 }: { who: Speaker; size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" style={{ flex: 'none', background: '#2a0f5e', borderRadius: 10 }}>
      {FACES[who]}
    </svg>
  )
}
