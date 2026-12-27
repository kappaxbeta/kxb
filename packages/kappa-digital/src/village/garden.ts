import { cropOf, give, have } from './items'
import { groundAt } from './land'
import { PLANTS } from './plants'
import { MOST, type Item, type Plant, type Village } from './state'
import { clear } from './world'

/** 0 is a seed in the ground, 1 is grown. */
export const growth = (plant: Plant, now: number): number => Math.max(0, Math.min(1, (now - plant.at) / 1000 / PLANTS[plant.kind].grows))
/** Whether there is something to take from it. */
export function ripe(plant: Plant, now: number): boolean {
  return growth(plant, now) >= 1 && now - plant.picked >= PLANTS[plant.kind].again * 1000
}
/** How far along the flower or the fruit is, for drawing it. */
export function readiness(plant: Plant, now: number): number {
  const { again, grows } = PLANTS[plant.kind]
  const since = plant.picked ? (now - plant.picked) / 1000 / again : ((now - plant.at) / 1000 - grows * 0.7) / (grows * 0.3)
  return Math.max(0, Math.min(1, since))
}

export const plantAt = (village: Village, x: number, z: number): Plant | undefined => village.plants.find((one) => one.x === x && one.z === z)

/** Plants want earth: grass, or sand for a palm. */
export function plantable(village: Village, kind: string, x: number, z: number): boolean {
  if (village.plants.length >= MOST.plants) return false
  const ground = groundAt(village.seed, x, z)
  if (ground !== 'grass' && !(ground === 'sand' && kind === 'palm')) return false
  if (!clear(village, 'out', x, z)) return false
  // Trees leave each other room, or a wood becomes a wall.
  return !PLANTS[kind].tree || !village.plants.some((one) => PLANTS[one.kind].tree && Math.max(Math.abs(one.x - x), Math.abs(one.z - z)) < 2)
}
export function plant(village: Village, kind: string, x: number, z: number, now: number): boolean {
  const seed: Item = `seed:${kind}`
  if (have(village, seed) < 1 || !plantable(village, kind, x, z)) return false
  give(village, seed, -1)
  village.plants.push({ id: village.next++, kind, x, z, at: now, picked: 0 })
  return true
}

/** Takes what is ripe; the plant stays and does it again. */
export function pick(village: Village, plant: Plant, now: number): number {
  if (!ripe(plant, now)) return 0
  const { gives } = PLANTS[plant.kind]
  give(village, cropOf(plant.kind), gives)
  plant.picked = now
  return gives
}
/** Out of the ground, and back into the pocket as a seed. */
export function dig(village: Village, plant: Plant): void {
  village.plants = village.plants.filter((one) => one !== plant)
  give(village, `seed:${plant.kind}`)
}
