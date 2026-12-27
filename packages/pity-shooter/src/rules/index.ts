/** The fight, from outside. */
export { accuracy, favourite, newTally, type Tally } from './stats'
export { addMatch, newCareer, readCareer, type Career } from './career'
export { awardsFor, type Award } from './awards'
export {
  BOOSTER_NAMES,
  boosted,
  isBooster,
  LASTS,
  MAX_HEALTH,
  MAX_SHIELD,
  secondsLeft,
  TIMED,
  type BoosterKind,
  type TimedKind,
} from './boosters'
export { eyesOf, hurt, launch, lookingAt, noteDeath, suffer, swap, type Lob } from './combat'
export type { Cue, Impact } from './cues'
export { strike } from './hitbox'
export { facingMiddle, type Fighter } from './fighter'
export { begin, drainCues, finish, join, leave, newMatch, ownedHere, ranked, step, take, type Match, type Phase } from './match'
export { bodyAt, EYES, still, TALL, type Body, type Drive } from './mover'
export { FULL_PITY, giftFor, SOFT } from './pity'
export { DEFAULTS, SEATS, TARGETS, type Settings } from './settings'
export { ARSENAL, isWeapon, WEAPONS, type WeaponKind } from './weapons'
