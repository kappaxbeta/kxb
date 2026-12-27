import * as THREE from 'three'
import { GUEST_KINDS, TOWER_KINDS, type GuestKind, type TowerKind } from '../sim'
import { Batch } from './batch'
import { glassMaterial } from './glass'
import { guestModel, TALL } from './guests'
import { setDawn } from './palette'
import { towerModel } from './towers'

/**
 * Everybody's picture for their button, taken of the thing itself.
 *
 * Drawn once per page in a small studio that is torn down again, so a model
 * that changes changes its button too and there is no folder of icons to keep.
 */
export type Portraits = Record<TowerKind | GuestKind, string>
const SIZE = 144
let taken: Portraits | null = null

export function portraits(): Portraits {
  if (taken) return taken
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(SIZE, SIZE, false)
  renderer.setClearColor(0, 0)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50)
  const material = glassMaterial()
  setDawn(0.6)
  const shoot = (geometry: THREE.BufferGeometry, high: number, wide: number, turn: number): string => {
    const batch = new Batch(geometry, material, 1)
    batch.begin()
    batch.add(0, 0, 0, { turn, tint: new THREE.Color('#ff4fb4'), own: 0.3 })
    batch.end()
    scene.add(batch.mesh)
    const reach = Math.max(high, wide) * 2.75
    camera.position.set(0, high * 0.5 + reach * 0.34, reach)
    camera.lookAt(0, high * 0.5, 0)
    renderer.render(scene, camera)
    const picture = renderer.domElement.toDataURL('image/png')
    scene.remove(batch.mesh)
    batch.dispose()
    return picture
  }
  const TOWER_HIGH: Record<TowerKind, number> = { palm: 1.35, slush: 1.05, boombox: 0.75, crt: 1.05, bust: 1.45 }
  taken = Object.fromEntries([
    ...TOWER_KINDS.map((kind) => [kind, shoot(towerModel(kind, 1), TOWER_HIGH[kind], 1, kind === 'palm' ? 0.3 : -0.35)]),
    ...GUEST_KINDS.map((kind) => [kind, shoot(guestModel(kind), kind === 'dolphin' ? 0.3 : TALL[kind], kind === 'limo' ? 1.15 : kind === 'dolphin' ? 0.95 : 0.6, kind === 'dolphin' || kind === 'limo' ? 1 : 0.45)]),
  ]) as Portraits
  material.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return taken
}
