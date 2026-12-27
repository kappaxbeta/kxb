/** The palette: every block a world can be built from, for the phone's picker. */

/**
 * One block on a shelf.
 *
 * `id` is what a placement stores and never changes; `name` is the web
 * picker's word for it in the asked-for language. `file` is the model the page
 * loads the first time the block is held, and `thumb` the picture the picker
 * shows - both paths on the service.
 */
export interface PaletteBlock {
  id: string
  name: string
  file: string
  thumb: string
}

/** A shelf - Terrain, Colour, Props - in the web picker's order. */
export interface PaletteGroup {
  id: string
  name: string
  blocks: PaletteBlock[]
}

export interface PaletteResponse {
  groups: PaletteGroup[]
  /** What a new builder holds: the web's DEFAULT_MODEL. */
  hold: string
}
