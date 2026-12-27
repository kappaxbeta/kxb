/**
 * What the phone's world page borrows from the web, in one import.
 *
 * Bundled by `scripts/phone-kit.ts`; the reader is kxbxo's
 * `src/sketch/world-kit.ts`. A name taken away here is a feature gone from an
 * app that is already installed, so add rather than rename.
 */

export { drawWord } from '@/app/world/_phone/book'
export { createBuddy } from '@/app/world/_phone/buddy'
export { castFlares } from '@/app/world/_phone/flares'
export { createMachines } from '@/app/world/_phone/machines'
export { createPen } from '@/app/world/_phone/pen'
export { dropTo } from '@/app/world/lounge/_sim/carry'
export { LIGHTNING_DAMAGE, LIGHTNING_EVERY, nearestFoe } from '@/app/world/lounge/_sim/lightning'
