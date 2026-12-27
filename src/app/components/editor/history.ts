/**
 * Going back, and forward again, as one thing a bar can draw.
 *
 * Its own type because three editors have it and one bar shows it: the page and
 * episode editors hand the bar whatever their document's history says, and the
 * bar does not need to know whose it is.
 */
export interface History {
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
}
