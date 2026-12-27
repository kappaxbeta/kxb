import { MAX_ANGLE, MAX_SPEED, MIN_SPEED, type Game, type Throw } from './game'
import { AIM_LIMIT } from './lane'
import { swipeToThrow, type Sample } from './swipe'
import { toLane, type View } from './view'

/**
 * Hands on the ball: a finger or a mouse, or the keyboard.
 *
 * Pointer: put it down where you want to stand - the ball jumps under it and
 * follows it across the approach - then flick toward the pins. See ./swipe for how a flick
 * becomes a throw. A drag that never goes up fast enough is just moving the
 * ball, so lining up and throwing are one gesture or two, as you like.
 *
 * Keyboard: arrows walk the ball across (left and right, or up and down when
 * the lane is lying on its side), A and D turn the aim, Q and E dial in
 * spin, and holding Space runs a power ring that throws when you let go.
 */
export interface InputHost {
  game(): Game
  view(): View
  throw(t: Throw): void
  /** Any press at all: the moment the browser lets us make sound. */
  gesture(): void
  /** False while a card is over the lane: nothing gets thrown from under it. */
  enabled(): boolean
}

export interface Input {
  update(dt: number): void
  /** Pointer position, -1 to 1 each way from the middle: what tilts the foil. */
  tilt: { x: number; y: number }
  dispose(): void
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function attachInput(canvas: HTMLCanvasElement, host: InputHost): Input {
  const keys = new Set<string>()
  const tilt = { x: 0, y: 0 }
  let samples: Sample[] | null = null
  let pointer: number | null = null

  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  /** A pointer event in lane widths, stamped for ./swipe. */
  const sample = (e: PointerEvent): Sample => {
    const p = local(e)
    const [x, y] = toLane(host.view(), p.x, p.y)
    return { x, y, t: e.timeStamp }
  }

  const follow = (s: Sample) => {
    host.game().aim.x = clamp(s.x, -AIM_LIMIT, AIM_LIMIT)
  }

  const down = (e: PointerEvent) => {
    host.gesture()
    if (!host.enabled() || host.game().phase !== 'aim' || pointer !== null) return
    pointer = e.pointerId
    canvas.setPointerCapture(e.pointerId)
    const s = sample(e)
    samples = [s]
    follow(s)
  }

  const move = (e: PointerEvent) => {
    const p = local(e)
    const v = host.view()
    tilt.x = clamp((p.x - v.w / 2) / (v.w / 2), -1, 1)
    tilt.y = clamp((p.y - v.h / 2) / (v.h / 2), -1, 1)
    if (e.pointerId !== pointer || !samples) return
    // Coalesced events are the finger's real path on a fast flick; without
    // them a 120 Hz swipe arrives as four points and the curl is lost.
    const all = e.getCoalescedEvents?.() ?? []
    for (const c of all.length ? all : [e]) samples.push(sample(c))
    if (samples.length > 120) samples.splice(0, samples.length - 120)
    follow(samples[samples.length - 1])
  }

  const up = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return
    pointer = null
    const s = samples
    samples = null
    if (!s || e.type === 'pointercancel') return
    s.push(sample(e))
    const g = host.game()
    if (g.phase !== 'aim') return
    const t = swipeToThrow(s, g.aim.x)
    if (t) host.throw(t)
  }

  const keydown = (e: KeyboardEvent) => {
    if (!host.enabled()) return
    if (e.target instanceof HTMLElement && e.target.closest('button, input, textarea')) return
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault()
    host.gesture()
    keys.add(e.code)
    const g = host.game()
    if (e.code === 'Space' && !e.repeat && g.phase === 'aim' && !g.aim.charging) {
      g.aim.charging = true
      g.t = 0
    }
  }

  const keyup = (e: KeyboardEvent) => {
    keys.delete(e.code)
    const g = host.game()
    if (e.code === 'Space' && g.aim.charging && g.phase === 'aim') {
      host.throw({
        x: g.aim.x,
        angle: g.aim.angle,
        speed: MIN_SPEED + g.aim.power * (MAX_SPEED - MIN_SPEED),
        spin: g.aim.spin,
      })
    }
  }

  const blur = () => {
    keys.clear()
    host.game().aim.charging = false
  }

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  window.addEventListener('keydown', keydown)
  window.addEventListener('keyup', keyup)
  window.addEventListener('blur', blur)

  return {
    tilt,
    update(dt) {
      const g = host.game()
      if (g.phase !== 'aim' || !host.enabled()) return
      const a = g.aim
      const axis = (neg: string, pos: string) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0)
      const walk = host.view().turned ? axis('ArrowUp', 'ArrowDown') : axis('ArrowLeft', 'ArrowRight')
      a.x = clamp(a.x + walk * 0.55 * dt, -AIM_LIMIT, AIM_LIMIT)
      a.angle = clamp(a.angle + axis('KeyA', 'KeyD') * 0.12 * dt, -MAX_ANGLE, MAX_ANGLE)
      a.spin = clamp(a.spin + axis('KeyQ', 'KeyE') * 1.1 * dt, -1, 1)
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', blur)
    },
  }
}
