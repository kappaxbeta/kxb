/**
 * Pity: falling blocks, for one.
 *
 * The rules only - no React, no canvas, no clock. The screen is `@kxb/pity/play`
 * and is a separate door so that a caller who wants to ask "would this clear?"
 * does not import a renderer to do it.
 */

export { KINDS, cellsOf, type Cell, type Kind, type Piece, type Turn } from './rules/pieces'
export { COLUMNS, HIDDEN, ROWS, type Well } from './rules/well'
export { gravityMs, levelAt, pointsFor } from './rules/score'
export { act, ghostOf, newGame, tick, type Action, type Game } from './rules/game'
