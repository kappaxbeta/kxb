/** Bots, by number: an id that every machine agrees on, and a name that goes with it. */
const NAMES = ['VHS', 'SYNTHIA', 'MODEM', 'CASIO', 'PIXEL', 'TURBO', 'DISKETTE', 'LAZER', 'NEONA', 'BEEPER', 'MIAMI', 'RAMONA']

export const botId = (index: number): string => `bot:${index}`
export const isBot = (id: string): boolean => id.startsWith('bot:')
export const botName = (id: string): string => NAMES[Number(id.slice(4)) % NAMES.length] ?? 'BOT'
