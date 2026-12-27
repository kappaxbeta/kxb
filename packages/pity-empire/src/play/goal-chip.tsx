import type { Desk } from './desk'
import styles from './hud.module.css'
import type { View } from './view'

/** The next sensible thing, and a tap that puts it in your hand. */
export function GoalChip({ view, desk }: { view: View; desk: Desk }) {
  const { goal, ui } = view
  if (!goal || ui.tool || view.here.chosen > 0) return null
  const go = () => {
    const home = view.here.mine ? ui.planet : (view.planets.find((one) => one.mine)?.id ?? ui.planet)
    if (goal.tool) {
      desk.set({ planet: home, tab: 'surface', drawer: goal.drawer ?? ui.drawer, panel: null })
      desk.take(goal.tool)
    } else desk.set({ planet: home, panel: goal.panel ?? null, building: null })
  }
  return (
    <button type="button" className={styles.goal} onClick={go}>
      <b>{goal.say}</b>
      <small>{goal.why}</small>
    </button>
  )
}
