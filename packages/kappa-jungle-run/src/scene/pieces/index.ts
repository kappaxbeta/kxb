import type * as THREE from 'three'
import { seeded, type Block, type Slab, type SlabKind, type Wall } from '../../course'
import { Kit } from '../kit'
import { block } from './blocks'
import { bridge } from './bridge'
import { crumble } from './crumble'
import { lean } from './growth'
import { leaf } from './leaf'
import { log } from './log'
import { mushroom } from './mushroom'
import { raft } from './raft'
import { stone } from './stone'
import { wall } from './wall'

/** What each kind of floor looks like. All built from their near end, top at y = 0, away from the camera. */
const LOOKS: Record<SlabKind, (slab: Slab, kit: Kit) => void> = { stone, log, leaf, bridge, crumble, raft, mushroom }

const kitFor = (seed: number) => new Kit(seeded(Math.floor(seed * 2 ** 31)))

export function buildSlab(slab: Slab): THREE.BufferGeometry {
  const kit = kitFor(slab.seed)
  LOOKS[slab.kind](slab, kit)
  return lean(kit.build(), slab.s1 - slab.s0, slab.rise)
}

export function buildWall(wish: Wall): THREE.BufferGeometry {
  const kit = kitFor(wish.seed)
  wall(wish, kit)
  return kit.build()
}

export function buildBlock(wish: Block): THREE.BufferGeometry {
  const kit = kitFor(wish.seed)
  block(wish, kit)
  return kit.build()
}
