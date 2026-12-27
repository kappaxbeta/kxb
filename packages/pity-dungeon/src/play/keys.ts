import type { Desk } from './desk'

/** The keyboard: arrows or WASD to go, space to wait, 1 and 2 to take, Escape for the menu. */
const WAYS: Record<string, number> = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 }

export function giveKeys(desk: Desk): () => void {
  const press = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const { screen, panel, run, card } = desk.read()
    const target = e.target as HTMLElement | null
    if (target?.closest?.('input, textarea, select, [contenteditable]') || screen !== 'play') return
    if (e.code === 'Escape' && !e.repeat) return desk.turnTo(panel ? null : 'menu')
    if (panel) return
    const { stage } = run
    if (stage.at === 'offer') {
      const thing = /^[12]$/.test(e.key) ? stage.things[Number(e.key) - 1] : undefined
      if (thing && card && !e.repeat) desk.take(thing)
      return
    }
    if (stage.at !== 'play') return
    // A button that has the focus is pressed by space, and that is the browser's business.
    const waits = e.code === 'Space' && !target?.closest?.('button, a')
    const way = WAYS[e.code]
    if (way === undefined && !waits) return
    e.preventDefault()
    if (way !== undefined) desk.go(way)
    else if (!e.repeat) desk.wait()
  }
  window.addEventListener('keydown', press)
  return () => window.removeEventListener('keydown', press)
}
