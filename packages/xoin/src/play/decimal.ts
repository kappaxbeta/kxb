import { spoken } from '@kxb/tongue'

/**
 * 1.234 with a point is one thousand and some to a German reader, so there the
 * point is a comma - in what is shown and in what is typed. A point typed in
 * German still counts as one, as it does on many keyboards.
 */
export const decimal = (figure: string): string => (spoken() === 'de' ? figure.replace('.', ',') : figure)
export const typed = (figure: string): number => Number(spoken() === 'de' ? figure.replace(',', '.') : figure)
