import type { Phase } from './game'
import { DEPTH, type Sea } from './sea'

/**
 * Where the screen is looking. The sea is nearly three screens deep, and what
 * this file decides is that the view rests on the horizon while you are on the
 * pier and goes down with the hook when it goes.
 */
export interface View {
  /** The canvas in CSS pixels, and how many real ones there are to each. */
  w: number
  h: number
  dpr: number
  /** CSS pixels per sea unit. */
  s: number
  sea: Sea
  /** The depth at the top edge of the screen; negative is sky. */
  top: number
}

/** How much of the resting view is sky, and how far down the screen a hook hangs. */
const HORIZON = 0.58
const HANG = 0.44
/** Room for the sea bed under the deepest hook. */
const FLOOR = 48

const restingTop = (sea: Sea) => -sea.h * HORIZON

export function newView(w: number, h: number, dpr: number, sea: Sea, top = restingTop(sea)): View {
  return { w, h, dpr, s: w / sea.w, sea, top }
}

/** Ease after the hook, or back up to the sun. */
export function follow(view: View, phase: Phase, hookY: number, dt: number) {
  const { sea } = view
  const wet = phase === 'sinking' || phase === 'fighting'
  const deepest = DEPTH + FLOOR - sea.h
  const goal = wet ? Math.max(restingTop(sea), Math.min(deepest, hookY - sea.h * HANG)) : restingTop(sea)
  view.top += (goal - view.top) * (1 - Math.exp(-dt * 4.5))
}

/** Draw in sea units from here on, nudged by a shake in CSS pixels. */
export function seaSpace(ctx: CanvasRenderingContext2D, v: View, dx = 0, dy = 0) {
  const k = v.dpr * v.s
  ctx.setTransform(k, 0, 0, k, v.dpr * dx, v.dpr * dy - v.top * k)
}

/** Back to CSS pixels. */
export function screenSpace(ctx: CanvasRenderingContext2D, v: View) {
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
}

/** Whether anything between these depths is on the screen. */
export const inView = (v: View, from: number, to: number) => to > v.top && from < v.top + v.sea.h

/** Scenery further off than the fish: it moves less than the camera does. */
export const further = (v: View, y: number, off: number) => y + (v.top + v.sea.h / 2 - y) * off
