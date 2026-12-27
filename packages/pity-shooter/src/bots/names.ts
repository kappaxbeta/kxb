/** What the bots are called. All of them are apologising. */
export const BOT_NAMES = ['OOPS', 'MY BAD', 'SORRY', 'PARDON', 'WHOOPS', 'AWKWARD', 'YIKES', 'EXCUSE ME'] as const

export const botId = (index: number): string => `bot:${index}`
export const isBotId = (id: string): boolean => id.startsWith('bot:')
export const botName = (id: string): string => BOT_NAMES[Number(id.slice(4)) % BOT_NAMES.length] ?? 'OOPS'
