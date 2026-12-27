import type { Desk } from './desk'

/** The keyboard: numbers for cards, E for the end of the turn, D for the deck, Escape for back. */
export function startKeys(desk: Desk): () => void {
  const press = (e: KeyboardEvent) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    const target = e.target as HTMLElement | null
    if (target?.closest?.('input, textarea, select, [contenteditable]')) return
    const { cover, panel, run } = desk.look()
    if (cover) return
    if (e.key === 'Escape') return desk.turnTo(null)
    if (e.key === 'd' || e.key === 'D') return desk.turnTo(panel === 'deck' ? null : 'deck')
    if (panel || run.stage.at !== 'fight') return
    if (e.key === 'e' || e.key === 'E') return void desk.do({ do: 'end' })
    const card = /^[1-9]$/.test(e.key) ? run.fight.hand[Number(e.key) - 1] : undefined
    if (card) desk.playCard(card.uid)
  }
  window.addEventListener('keydown', press)
  return () => window.removeEventListener('keydown', press)
}
