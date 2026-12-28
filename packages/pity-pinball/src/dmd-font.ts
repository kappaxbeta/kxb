/**
 * A five-by-seven dot font, and a raster to write it into: the dot-matrix
 * display in the backbox.
 *
 * Hand-drawn rather than rasterised from a web font, because a canvas only
 * draws a font the page has finished loading, and the display must read the
 * same on the very first frame on every machine - and because a real DMD is
 * exactly this: a grid of dots, each one on or off, each glyph somebody laid
 * out by hand. Unknown characters draw as a blank.
 */

const GLYPHS: Record<string, string> = {
  A: '01110 10001 10001 11111 10001 10001 10001',
  Ä: '01010 00000 01110 10001 11111 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11100 10010 10001 10001 10001 10010 11100',
  E: '11111 10000 10000 11110 10000 10000 11111',
  F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111',
  H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 10001 11001 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  Ö: '01010 00000 01110 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  Ü: '01010 00000 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010',
  X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100',
  Z: '11111 00001 00010 00100 01000 10000 11111',
  '0': '01110 10001 10011 10101 11001 10001 01110',
  '1': '00100 01100 00100 00100 00100 00100 01110',
  '2': '01110 10001 00001 00010 00100 01000 11111',
  '3': '11111 00010 00100 00010 00001 10001 01110',
  '4': '00010 00110 01010 10010 11111 00010 00010',
  '5': '11111 10000 11110 00001 00001 10001 01110',
  '6': '00110 01000 10000 11110 10001 10001 01110',
  '7': '11111 00001 00010 00100 01000 01000 01000',
  '8': '01110 10001 10001 01110 10001 10001 01110',
  '9': '01110 10001 10001 01111 00001 00010 01100',
  '.': '00000 00000 00000 00000 00000 01100 01100',
  ',': '00000 00000 00000 00000 01100 00100 01000',
  '!': '00100 00100 00100 00100 00100 00000 00100',
  '?': '01110 10001 00001 00010 00100 00000 00100',
  ':': '00000 01100 01100 00000 01100 01100 00000',
  '-': '00000 00000 00000 11111 00000 00000 00000',
  "'": '00100 00100 01000 00000 00000 00000 00000',
  '*': '00000 10101 01110 11111 01110 10101 00000',
  '/': '00001 00010 00010 00100 01000 01000 10000',
  '·': '00000 00000 00000 00100 00000 00000 00000',
  ' ': '00000 00000 00000 00000 00000 00000 00000',
}

const ROWS: Record<string, number[][]> = Object.fromEntries(
  Object.entries(GLYPHS).map(([glyph, rows]) => [glyph, rows.split(' ').map((row) => [...row].map(Number))]),
)

export const DMD = { width: 128, height: 32 }

/** How wide `text` comes out at `scale`, in dots: five per glyph and one between. */
export function measure(text: string, scale = 1): number {
  return text.length === 0 ? 0 : (text.length * 6 - 1) * scale
}

/**
 * Write `text` into `dots` (one byte per dot, row-major, DMD.width wide) with
 * its top-left at (x, y), each font dot drawn `scale` dots square, at
 * `level` brightness (0-255).
 */
export function write(dots: Uint8Array, text: string, x: number, y: number, scale = 1, level = 255): void {
  let cursor = x
  for (const glyph of text.toUpperCase()) {
    const rows = ROWS[glyph] ?? ROWS[' ']
    for (let row = 0; row < 7; row += 1) {
      for (let column = 0; column < 5; column += 1) {
        if (!rows[row][column]) continue
        for (let dy = 0; dy < scale; dy += 1) {
          for (let dx = 0; dx < scale; dx += 1) {
            const px = cursor + column * scale + dx
            const py = y + row * scale + dy
            if (px >= 0 && px < DMD.width && py >= 0 && py < DMD.height) dots[py * DMD.width + px] = level
          }
        }
      }
    }
    cursor += 6 * scale
  }
}

/** Write `text` centred across the display. */
export function centre(dots: Uint8Array, text: string, y: number, scale = 1, level = 255): void {
  write(dots, text, Math.floor((DMD.width - measure(text, scale)) / 2), y, scale, level)
}
