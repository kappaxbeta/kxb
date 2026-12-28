import { t } from '../german'

/**
 * What a player is called. A war writes its own two names in English, because
 * both machines and every save have to agree on them; anybody else's name is
 * theirs, also when it happens to be a word.
 */
export const called = (name: string): string => (name === 'You' || name === 'Player 2' ? t(name) : name)
