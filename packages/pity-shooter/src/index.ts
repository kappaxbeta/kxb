/**
 * Pity Shooter, from outside: one component, its shop window, and the way an
 * island code becomes a seed. How many files it takes to grow an island and
 * have a fight on it is this folder's business - see ./play/pity-shooter for
 * the map.
 */
export { PityShooter, type PityShooterProps } from './play/pity-shooter'
export { ShooterPreview } from './play/preview'
export { freshSeed, seedFromCode } from './world'
