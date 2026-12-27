/** The invitation: ten letters nobody can mistake for each other, which are also the only way in. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const LONG = 10

export function newCode(): string {
  const roll = crypto.getRandomValues(new Uint32Array(LONG))
  return [...roll].map((one) => LETTERS[one % LETTERS.length]).join('')
}
export const spaced = (code: string): string => `${code.slice(0, 5)}-${code.slice(5)}`

/** Out of whatever somebody pasted: the code, the code with a dash, or the whole link. */
export function readCode(text: string): string | null {
  const linked = /[?&]visit=([^&#\s]+)/i.exec(text)?.[1] ?? text
  const code = linked.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return code.length === LONG && [...code].every((one) => LETTERS.includes(one)) ? code : null
}
/** The room it opens. */
export const topicOf = (code: string): string => `kappa-digital-${code}`
