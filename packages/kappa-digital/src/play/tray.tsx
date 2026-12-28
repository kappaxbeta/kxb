import { t } from '../german'
import { TREATS, type TreatKind } from '../village'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'

/** What the robot sold, ready to be used on the spot, wherever that is. Not there at all while there is none of it. */
export function Tray({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const got = (Object.keys(TREATS) as TreatKind[]).filter((kind) => desktop.stash[kind] > 0)
  if (got.length === 0) return null
  const open = desktop.panel === 'stash'
  return (
    <>
      <button type="button" className={styles.key} aria-expanded={open} aria-pressed={open} onClick={() => desk.panel('stash')}>
        {t('TREATS')} <kbd>T</kbd>
      </button>
      {open &&
        got.map((kind) => (
          <button key={kind} type="button" className={styles.key} onClick={() => desk.stash.use(kind)}>
            {t('{verb} {treat} ×{n}', { verb: t.any(TREATS[kind].verb), treat: t.any(TREATS[kind].name).toUpperCase(), n: desktop.stash[kind] })}
          </button>
        ))}
    </>
  )
}
