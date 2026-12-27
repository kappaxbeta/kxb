/**
 * Aura: what the balls add up to.
 *
 * Every fifty held are a charge, and a charge is one fall that does not
 * count. So a ball is never only a number going up - the row that is a bit
 * out of the way is the next mistake, paid for in advance.
 */
export const CHARGE = 50
export const CHARGES = 3
export const FULL = CHARGE * CHARGES
/** Shaken loose by running into something. */
export const SPILL = 10

export const chargesIn = (aura: number) => Math.floor(aura / CHARGE)
