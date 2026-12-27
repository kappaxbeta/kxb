import type { Dir } from '../rules'
import type { Desk } from './desk'

/** The keyboard: arrows or WASD to tilt, Z to take one back, R to start over, H for pity, Escape for the menu. */
const WAYS: Record<string, Dir> = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 }

export function giveKeys(desk: Desk): () => void {
  const press = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const { screen, panel, solved } = desk.read()
    const target = e.target as HTMLElement | null
    if (target?.closest?.('input, textarea, select, [contenteditable]') || screen !== 'play') return
    if (e.code === 'Escape' && !e.repeat) return desk.turnTo(panel ? null : 'menu')
    if (panel || solved) return
    const way = WAYS[e.code]
    if (way !== undefined) {
      e.preventDefault()
      if (!e.repeat) desk.go(way)
      return
    }
    if (e.code === 'KeyZ' || e.code === 'Backspace') {
      e.preventDefault()
      return desk.undo()
    }
    if (e.repeat) return
    if (e.code === 'KeyR') desk.restart()
    if (e.code === 'KeyH') desk.ask()
  }
  window.addEventListener('keydown', press)
  return () => window.removeEventListener('keydown', press)
}
