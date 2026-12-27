import * as THREE from 'three'
import { Kit, type Look } from './kit'

/** The mailbox at the player's door, and its flag, which stands up while there is something to read. */
const BODY: Look = { colour: '#01cdfe', edge: 0.6 }
const lit = (colour: string): Look => ({ colour, glow: 1, edge: 0 })

let box: THREE.BufferGeometry | null = null
export function mailboxGeometry(): THREE.BufferGeometry {
  if (box) return box
  const kit = new Kit().box(0, 0, 0, 0.14, 0.75, 0.14, { colour: '#fff6fd' }).box(0, 0, 0, 0.42, 0.08, 0.42, { colour: '#b99aff' })
  // A loaf: a box with half a barrel on it.
  const loaf: [number, number][] = [[0.25, 0], ...Array.from({ length: 11 }, (_, index): [number, number] => [Math.cos((index / 10) * Math.PI) * 0.25, 0.22 + Math.sin((index / 10) * Math.PI) * 0.25]), [-0.25, 0]]
  kit.at(0, 0.75, 0).slab(loaf, null, 0, 0.7, BODY)
  const near = loaf.map(([x, y]): [number, number] => [x * 0.84, 0.035 + y * 0.84])
  kit.slab(near, null, 0.36, 0.03, { colour: '#ff71ce', edge: 0.4 })
  // An envelope, for anybody who has never seen a mailbox.
  kit.box(0, 0.1, 0.385, 0.26, 0.18, 0.02, lit('#ffffff'))
  kit.quad([-0.13, 0.28, 0.4], [0, 0.17, 0.4], [0.13, 0.28, 0.4], [0, 0.28, 0.4], lit('#ff71ce'))
  return (box = kit.build())
}
let flag: THREE.BufferGeometry | null = null
export const flagGeometry = (): THREE.BufferGeometry =>
  (flag ??= new Kit().box(0, 0, 0, 0.04, 0.5, 0.05, lit('#fffb96')).box(0, 0.32, 0.12, 0.04, 0.2, 0.2, lit('#fffb96')).build())
