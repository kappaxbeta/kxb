import * as THREE from 'three'
import type { Block } from '../../course'
import { blade, box, Kit, stick } from '../kit'
import { BARK, flower, MOSS, someOf, tuft } from './growth'

/** Something to go round: a boulder. Built round its own middle, standing on y = 0. */
function rock(block: Block, kit: Kit): void {
  const r = block.half
  kit.add(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.72, 0.85).translate(0, 0.52, 0), (f) => (f.up > 0.65 ? someOf(kit, MOSS) : someOf(kit, ['#6f7468', '#5f655b', '#7e8375'])), { rough: 0.12, speckle: 0.14 })
  kit.add(new THREE.IcosahedronGeometry(r * 0.45, 0).translate(r * 0.7, 0.2, 0.3), '#6a6f63', { rough: 0.06 })
  tuft(kit, 0, r * 0.72 + 0.42, 0, 0.4)
}

/** Something to jump: roots across the way, with thorns nobody wants to touch. */
function root(block: Block, kit: Kit): void {
  const wide = block.half + 0.25
  const tall = block.y1 - block.y0
  for (const [z, r, lift] of [[0.12, 0.24, 1], [-0.16, 0.19, 0.72]] as const) {
    const parts = 7
    const at = (n: number) => {
      const u = n / parts
      return new THREE.Vector3(-wide + wide * 2 * u, (Math.sin(u * Math.PI * 3 + z * 9) * 0.13 + 0.5) * lift * tall * 0.95, z + Math.sin(u * 9) * 0.1)
    }
    for (let n = 0; n < parts; n += 1) {
      kit.add(stick(at(n), at(n + 1), r, r, 7), someOf(kit, ['#9c3f3a', '#8a342f', '#ad4c42']))
      const from = at(n + 0.5)
      kit.add(new THREE.ConeGeometry(0.09, 0.36, 4).rotateX(kit.between(-0.5, 0.5)).translate(from.x, from.y + r + 0.1, from.z), '#ffe2b8', { glow: 0.2 })
    }
  }
  for (const side of [-1, 1]) kit.add(new THREE.IcosahedronGeometry(0.42, 0).translate(side * wide, 0.12, 0), someOf(kit, BARK), { rough: 0.08 })
}

/** Something to slide under: a trunk on two posts, with a curtain of leaves that says how low. */
function branch(block: Block, kit: Kit): void {
  const wide = block.half + 0.35
  const low = block.y0 - (block.y1 - 3.4)
  for (const side of [-1, 1]) {
    kit.add(box(0.42, low + 1.5, 0.46, side * wide, (low + 1.5) / 2 - 0.4, 0, [1, 3, 1]), someOf(kit, ['#9a9d8c', '#8b8f80']), { rough: 0.06 })
  }
  kit.add(stick(new THREE.Vector3(-wide - 0.6, low + 0.85, 0.1), new THREE.Vector3(wide + 0.6, low + 0.75, -0.1), 0.56, 0.47, 9), (f) => (f.up > 0.7 ? someOf(kit, MOSS) : someOf(kit, BARK)), { rough: 0.05 })
  const many = Math.round(wide * 5)
  for (let n = 0; n <= many; n += 1) {
    const x = -wide + (wide * 2 * n) / many
    const long = kit.between(0.5, 0.75)
    const hang = blade(long, 0.34, 0, 2).rotateX(Math.PI * 0.86).translate(x, low + 0.62, 0.42)
    kit.add(hang, n % 3 === 0 ? '#ffd84d' : someOf(kit, ['#58b03c', '#79cc4c']), { wind: 0.12, glow: n % 3 === 0 ? 0.3 : 0 })
  }
  for (let n = 0; n < 5; n += 1) flower(kit, kit.between(-wide, wide), low + 1.3, kit.between(-0.2, 0.2))
}

export function block(wish: Block, kit: Kit): void {
  if (wish.kind === 'rock') rock(wish, kit)
  else if (wish.kind === 'root') root(wish, kit)
  else branch(wish, kit)
}
