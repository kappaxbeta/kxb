/**
 * Every gradient the drawings use, once, in a picture of no size.
 *
 * One set for the whole table, rather than one inside each of forty small
 * SVGs. Not `display: none`: a gradient in something that is not rendered
 * paints nothing.
 */
const RAMPS: Record<string, readonly [at: number, color: string][]> = {
  pink: [
    [0, '#ffd0ea'],
    [0.45, '#ff6fbf'],
    [1, '#e0329b'],
  ],
  aqua: [
    [0, '#e2fbff'],
    [0.45, '#74e3ff'],
    [1, '#2f9ff2'],
  ],
  gold: [
    [0, '#fff8d8'],
    [0.5, '#ffd667'],
    [1, '#ff9a5a'],
  ],
  mint: [
    [0, '#effff9'],
    [0.5, '#8dffd8'],
    [1, '#31cfb0'],
  ],
  violet: [
    [0, '#e6d9ff'],
    [0.5, '#a983ff'],
    [1, '#6a3df0'],
  ],
  pearl: [
    [0, '#ffffff'],
    [0.5, '#f3e6ff'],
    [1, '#cfc2f5'],
  ],
  chrome: [
    [0, '#ffffff'],
    [0.3, '#9fd8ff'],
    [0.49, '#5b46c9'],
    [0.51, '#ffe9f6'],
    [0.75, '#ff9bd0'],
    [1, '#8b5cff'],
  ],
  sunset: [
    [0, '#ffe29a'],
    [0.4, '#ff8a6b'],
    [0.75, '#ff3ea5'],
    [1, '#8b3df0'],
  ],
  marble: [
    [0, '#ffffff'],
    [0.55, '#e9dcf8'],
    [1, '#a99bd6'],
  ],
  dark: [
    [0, '#4a2c96'],
    [1, '#1c0f3d'],
  ],
}

export function Defs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        {Object.entries(RAMPS).map(([name, stops]) => (
          <linearGradient key={name} id={`pd-${name}`} x1="0.2" y1="0" x2="0.5" y2="1">
            {stops.map(([at, color]) => (
              <stop key={at} offset={at} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>
    </svg>
  )
}
