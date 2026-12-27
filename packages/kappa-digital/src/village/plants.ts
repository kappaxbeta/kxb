/** What grows. Seconds are real ones: a garden goes on while nobody is looking. */
export interface PlantKind {
  name: string
  tree: boolean
  colour: string
  /** The middle of the flower, or the leaves. */
  second: string
  /** From seed to grown, and from picked to ready again. */
  grows: number
  again: number
  /** What the seed costs, and what one flower or fruit sells for. */
  price: number
  worth: number
  /** How many come off at once. */
  gives: number
  /** Bars of signal before the vendor has it. */
  needs: number
  /** The note a flower hums, in semitones: any of them sound well together. */
  note: number
  crop: string
}

const flower = (name: string, colour: string, second: string, note: number, price: number, needs: number): PlantKind => ({
  name, tree: false, colour, second, grows: 60, again: 45, price, worth: Math.round(price * 1.4), gives: 1, needs, note, crop: name,
})
const tree = (name: string, crop: string, colour: string, second: string, price: number, needs: number): PlantKind => ({
  name, tree: true, colour, second, grows: 180, again: 120, price, worth: Math.round(price * 0.35), gives: 3, needs, note: 0, crop,
})

export const PLANTS: Record<string, PlantKind> = {
  tulip: flower('Pixel tulip', '#ff71ce', '#fffb96', 0, 6, 1),
  daisy: flower('Laser daisy', '#ffffff', '#ff9a5c', 3, 6, 1),
  poppy: flower('Neon poppy', '#ff3f7f', '#2a1458', 5, 8, 1),
  lily: flower('Holo lily', '#7df9ff', '#ffffff', 7, 12, 2),
  rose: flower('Glitch rose', '#b967ff', '#05ffa1', 10, 18, 3),
  peach: tree('Sunset peach tree', 'Sunset peach', '#ff9a7a', '#ff8fd2', 40, 1),
  lemon: tree('Glow lemon tree', 'Glow lemon', '#fff45c', '#3fe0b0', 40, 1),
  palm: tree('Coco disc palm', 'Coco disc', '#e8fbff', '#1fd1c4', 50, 2),
  melon: tree('Cube melon tree', 'Cube melon', '#05ffa1', '#8a6bff', 65, 3),
  plum: tree('Star plum tree', 'Star plum', '#c77dff', '#5b7bff', 80, 4),
}
