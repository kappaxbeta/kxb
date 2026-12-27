import { sortOf } from '../sim'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { isLaid } from './ui'
import type { View } from './view'

/** While something is in hand: what to do with it. Afterwards, for a moment: another of the same. */
export function ToolBar({ view, desk }: { view: View; desk: Desk }) {
  const { tool, spot, again, panel, building, chosen } = view.ui
  if (!tool) {
    if (!again || (panel && panel !== 'build') || building !== null || chosen.size > 0) return null
    return (
      <button type="button" className={styles.again} onClick={() => desk.take(again)}>
        {again === 'raze' ? 'DEMOLISH MORE' : `MORE: ${sortOf(again).name.toUpperCase()}`}
      </button>
    )
  }
  if (tool === 'raze')
    return (
      <div className={styles.tool} data-raze>
        <span>
          <b>Demolish</b> Tap a building or a street, or drag along several streets and walls. Half of it comes back.
        </span>
        <button type="button" onClick={() => desk.take(null)}>
          DONE
        </button>
      </div>
    )
  const laid = isLaid(tool)
  return (
    <div className={styles.tool}>
      <span>
        <b>{sortOf(tool).name}</b> {laid ? 'Drag to lay it. Two fingers move and turn the view.' : spot ? 'Tap it again to build, or tap somewhere else.' : 'Tap where it should stand.'}
      </span>
      {!laid && (
        <button type="button" className={styles.yes} disabled={!spot} onClick={() => desk.drop()}>
          BUILD
        </button>
      )}
      <button type="button" onClick={() => desk.take(null)}>
        DONE
      </button>
    </div>
  )
}
