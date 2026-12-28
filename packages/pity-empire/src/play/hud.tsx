import { nameOf } from '../sim'
import { t, type Words } from '../german'
import { ArmyBar } from './army-bar'
import { BuildPanel } from './build-panel'
import { BuildingCard } from './building-card'
import type { Desk, Desktop } from './desk'
import { EndCard } from './end-card'
import { FleetPanel } from './fleet-panel'
import { GalaxyCard } from './galaxy-card'
import { GoalChip } from './goal-chip'
import styles from './hud.module.css'
import { MenuPanel } from './menu-panel'
import { Names } from './names'
import { NewsStack } from './news-stack'
import { PeoplePanel } from './people-panel'
import { PlaceBar } from './place-bar'
import { Recruits } from './recruits'
import { SavesPanel } from './saves-panel'
import { ToolBar } from './tool-bar'
import { TopBar } from './top-bar'
import type { Panel } from './ui'

/**
 * Everything over the picture while a war is on. One panel at a time: beside
 * the picture where there is room, and along the bottom of a phone.
 */
const DOCK: { panel: Exclude<Panel, null>; name: Words }[] = [
  { panel: 'build', name: 'BUILD' },
  { panel: 'people', name: 'PEOPLE' },
  { panel: 'army', name: 'ARMY' },
  { panel: 'fleet', name: 'FLEET' },
  { panel: 'saves', name: 'SAVE' },
]

export function Hud({ desktop, desk }: { desktop: Desktop; desk: Desk }) {
  const { view, loud } = desktop
  const { ui } = view
  const card = !ui.panel && !ui.tool && (view.building !== null || ui.tab === 'galaxy')
  const title = ui.panel
    ? { build: t('Build'), people: t('People'), army: t('Barracks'), fleet: t('Fleet'), menu: 'Pity Empire', saves: t('Saved wars') }[ui.panel]
    : view.building && ui.tab !== 'galaxy'
      ? view.building.name
      : view.rock
        ? t('Asteroid')
        : view.here.name
  // On a phone the list gives way to the ground it is about to be used on.
  const tucked = ui.panel === 'build' && ui.tool !== null
  return (
    <div className={styles.hud} data-open={ui.panel || card || undefined}>
      {ui.tab === 'galaxy' && <Names view={view} desk={desk} />}
      <TopBar view={view} desk={desk} loud={loud} />
      <PlaceBar view={view} desk={desk} />
      <div className={styles.left}>
        <GoalChip view={view} desk={desk} />
        <NewsStack desktop={desktop} desk={desk} />
      </div>
      {(ui.panel || card) && (
        <aside className={styles.panel} data-tucked={tucked || undefined} aria-label={title}>
          <div className={styles.panelHead}>
            <h2>{title}</h2>
            <button type="button" aria-label={t('Close')} onClick={() => desk.set({ panel: null, building: null, rock: null, ...(card && ui.tab === 'galaxy' ? { tab: 'galaxy' as const } : {}) })} hidden={card && ui.tab === 'galaxy' && !view.rock}>
              ✕
            </button>
          </div>
          <div className={styles.panelBody}>
            {ui.panel === 'build' && <BuildPanel view={view} desk={desk} />}
            {ui.panel === 'people' && <PeoplePanel view={view} desk={desk} />}
            {ui.panel === 'army' && (view.here.mine ? <Recruits view={view} desk={desk} which="recruits" /> : <p className={styles.note}>{t('No barracks of yours here.')}</p>)}
            {ui.panel === 'fleet' && <FleetPanel view={view} desk={desk} />}
            {ui.panel === 'menu' && <MenuPanel view={view} desk={desk} desktop={desktop} />}
            {ui.panel === 'saves' && <SavesPanel desk={desk} desktop={desktop} />}
            {card && (ui.tab === 'galaxy' ? <GalaxyCard view={view} desk={desk} /> : <BuildingCard view={view} desk={desk} />)}
          </div>
        </aside>
      )}
      <div className={styles.bottom}>
        <ToolBar view={view} desk={desk} />
        <ArmyBar view={view} desk={desk} />
        <nav className={styles.dock} aria-label={t('What to do')}>
          {DOCK.map(({ panel, name }) => (
            <button key={panel} type="button" aria-pressed={ui.panel === panel} onClick={() => desk.set({ panel: ui.panel === panel ? null : panel, building: null, chosen: new Set(), rock: null, ...(panel === 'build' ? { tab: 'surface' as const } : { tool: null, spot: null }) })}>
              {t(name)}
            </button>
          ))}
        </nav>
      </div>
      {ui.box && <Frame box={ui.box} />}
      <EndCard view={view} desk={desk} />
      <p className={styles.quiet} role="status">
        {ui.tool ? (ui.tool === 'raze' ? t('Demolishing') : t('{name} in hand', { name: t.any(nameOf(ui.tool)) })) : ''}
      </p>
    </div>
  )
}

function Frame({ box: [x0, y0, x1, y1] }: { box: [number, number, number, number] }) {
  return <div className={styles.frame} style={{ position: 'fixed', left: Math.min(x0, x1), top: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) }} />
}
