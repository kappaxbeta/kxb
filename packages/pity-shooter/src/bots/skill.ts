/**
 * Three kinds of opponent, as a handful of numbers each.
 *
 * None of them cheats: they see what a ray can see, turn at a speed and miss
 * by an amount. What a harder bot has is a shorter wait before it notices you
 * and a steadier hand once it has.
 */

export const SKILLS = {
  soft: { label: 'SOFT', notice: 0.75, wander: 0.18, turn: 3.4, grip: 9, sees: 34, trigger: 0.5 },
  fair: { label: 'FAIR', notice: 0.42, wander: 0.088, turn: 5.5, grip: 14, sees: 48, trigger: 0.72 },
  mean: { label: 'MEAN', notice: 0.2, wander: 0.026, turn: 10, grip: 24, sees: 66, trigger: 0.92 },
} as const

export type SkillName = keyof typeof SKILLS
export type Skill = (typeof SKILLS)[SkillName]

export const SKILL_NAMES = Object.keys(SKILLS) as SkillName[]
export const isSkill = (value: unknown): value is SkillName =>
  typeof value === 'string' && Object.hasOwn(SKILLS, value)
