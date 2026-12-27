'use client'

import { useEffect, type RefObject } from 'react'
import { becomeThumbs, letGo, turn, type Hands } from './hands'

/**
 * A keyboard and a mouse.
 *
 * WASD or arrows to run, space to jump, the mouse to look and shoot, right
 * button or shift to look closer, Q or the wheel for the other gun. The mouse
 * is locked to the game while you play; `onFree` says when it has been let go,
 * which is what Escape does.
 *
 * Where the browser will not lock it - an iframe without permission, for one -
 * dragging looks instead, so the game is awkward there rather than impossible.
 */

const AHEAD = new Set(['KeyW', 'ArrowUp'])
const BACK = new Set(['KeyS', 'ArrowDown'])
const LEFT = new Set(['KeyA', 'ArrowLeft'])
const RIGHT = new Set(['KeyD', 'ArrowRight'])

/** One listener set, on for as long as it is wanted. Returns the way to take it off. */
function attach(
  element: HTMLElement,
  hands: Hands,
  onFree: () => void,
  onBoard: (open: boolean) => void,
  onMute: () => void,
): () => void {
  const held = new Set<string>()
  const legs = () => {
    const any = (keys: Set<string>) => [...keys].some((key) => held.has(key))
    hands.ahead = Number(any(AHEAD)) - Number(any(BACK))
    hands.aside = Number(any(RIGHT)) - Number(any(LEFT))
  }
  const locked = () => document.pointerLockElement === element
  let dragging = false
  let wasLocked = false

  const down = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const { code } = event
    const known = AHEAD.has(code) || BACK.has(code) || LEFT.has(code) || RIGHT.has(code)
    if (known || code === 'Space' || code === 'Tab') event.preventDefault()
    if (event.repeat) return
    held.add(code)
    legs()
    if (code === 'Space') hands.jump = true
    else if (code === 'KeyQ' || code === 'KeyE') hands.swap = true
    else if (code === 'ShiftLeft') hands.zoom = true
    else if (code === 'KeyM') onMute()
    else if (code === 'Tab') onBoard(true)
    // With the mouse locked the browser takes Escape for itself and `lock` hears about it; without, it is ours.
    else if (code === 'Escape' && !locked()) onFree()
  }
  const up = (event: KeyboardEvent) => {
    held.delete(event.code)
    legs()
    if (event.code === 'ShiftLeft') hands.zoom = false
    if (event.code === 'Tab') onBoard(false)
  }
  const press = (event: MouseEvent) => {
    // A tap is followed by a pretend click. ./thumbs has already heard the real thing.
    if (window.matchMedia('(pointer: coarse)').matches) return
    becomeThumbs(hands, false)
    if (event.button === 2) hands.zoom = true
    if (event.button !== 0) return
    if (locked()) hands.fire = true
    else {
      dragging = true
      hands.fire = true
      grab(element)
    }
  }
  const release = (event: MouseEvent) => {
    if (event.button === 2) hands.zoom = false
    if (event.button === 0) hands.fire = dragging = false
  }
  const slide = (event: MouseEvent) => {
    if (locked() || dragging) turn(hands, event.movementX, event.movementY)
  }
  const wheel = (event: WheelEvent) => {
    if (locked() && Math.abs(event.deltaY) > 8 && !wheeled) {
      hands.swap = true
      wheeled = true
      window.setTimeout(() => (wheeled = false), 220)
    }
  }
  let wheeled = false
  const lock = () => {
    if (locked()) wasLocked = true
    else if (wasLocked) {
      wasLocked = false
      held.clear()
      letGo(hands)
      onFree()
    }
  }
  const blur = () => {
    held.clear()
    letGo(hands)
  }
  const menu = (event: Event) => event.preventDefault()

  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('mouseup', release)
  window.addEventListener('mousemove', slide)
  window.addEventListener('blur', blur)
  document.addEventListener('pointerlockchange', lock)
  element.addEventListener('mousedown', press)
  element.addEventListener('wheel', wheel, { passive: true })
  element.addEventListener('contextmenu', menu)
  lock()
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('mouseup', release)
    window.removeEventListener('mousemove', slide)
    window.removeEventListener('blur', blur)
    document.removeEventListener('pointerlockchange', lock)
    element.removeEventListener('mousedown', press)
    element.removeEventListener('wheel', wheel)
    element.removeEventListener('contextmenu', menu)
    onBoard(false)
    letGo(hands)
  }
}

/** Asks for the mouse. Only works from a click or a key, and may be refused; neither is an error. */
export function grab(element: HTMLElement | null): void {
  if (!element?.requestPointerLock || window.matchMedia('(pointer: coarse)').matches) return
  try {
    const asked = element.requestPointerLock() as unknown as Promise<void> | undefined
    asked?.catch(() => {})
  } catch {
    // Refused outright. Dragging still looks.
  }
}

export function letMouseGo(): void {
  if (document.pointerLockElement) document.exitPointerLock()
}

export function Mouse({
  target,
  hands,
  onFree,
  onBoard,
  onMute,
}: {
  target: RefObject<HTMLElement | null>
  hands: Hands
  onFree: () => void
  onBoard: (open: boolean) => void
  onMute: () => void
}) {
  useEffect(() => {
    if (!target.current) return
    return attach(target.current, hands, onFree, onBoard, onMute)
  }, [target, hands, onFree, onBoard, onMute])
  return null
}
