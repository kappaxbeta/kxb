import { H, W } from './grid'

/**
 * Where the board sits on the screen: the largest whole tile that fits under
 * the HUD, centred. Everything that draws or reads the pointer goes through
 * this, in CSS pixels; the device pixel ratio is applied once, by the engine.
 */
export interface View {
  w: number
  h: number
  dpr: number
  /** CSS pixels per tile. */
  s: number
  /** The board's top-left corner. */
  ox: number
  oy: number
}

export function fitView(w: number, h: number, dpr: number, top: number, bottom: number): View {
  const side = 10
  const s = Math.max(6, Math.floor(Math.min((w - side * 2) / W, (h - top - bottom) / H)))
  return {
    w,
    h,
    dpr,
    s,
    ox: Math.round((w - W * s) / 2),
    oy: Math.round(top + (h - top - bottom - H * s) / 2),
  }
}

/** A tile position (centre at x + 0.5) to the screen. */
export const screenX = (v: View, x: number) => v.ox + (x + 0.5) * v.s
export const screenY = (v: View, y: number) => v.oy + (y + 0.5) * v.s
