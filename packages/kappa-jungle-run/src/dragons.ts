/**
 * The twelve Kappas.
 *
 * Same dragon, same legs; the colour is yours and so is the light he runs in.
 * `aura` is picked against the jungle rather than out of his paint: a green
 * dragon's balls still have to be seen in a green forest.
 */
export interface Dragon {
  id: string
  name: string
  /** His file in `/xp/packs/critters`. */
  file: string
  /** Skin, belly, wings: enough to know him by on a button. */
  paint: readonly [string, string, string]
  aura: string
}

export const DRAGONS: readonly Dragon[] = [
  { id: 'red', name: 'Ember', file: 'Kappa', paint: ['#d3191b', '#ffd45a', '#1fb4c6'], aura: '#ffb23e' },
  { id: 'orange', name: 'Mango', file: 'Kappa_Orange', paint: ['#f27a1a', '#fff0b8', '#2d5fd0'], aura: '#6fb4ff' },
  { id: 'gold', name: 'Treasure', file: 'Kappa_Gold', paint: ['#eab021', '#fff3c4', '#b32438'], aura: '#ffe469' },
  { id: 'toxic', name: 'Toxic', file: 'Kappa_Toxic', paint: ['#a6e01e', '#3b2a52', '#8a2be0'], aura: '#d06bff' },
  { id: 'green', name: 'Fern', file: 'Kappa_Green', paint: ['#3fa535', '#f6eb9a', '#f2c230'], aura: '#fff06a' },
  { id: 'mint', name: 'Mint', file: 'Kappa_Mint', paint: ['#4fcfa8', '#fffbe0', '#ff7f7a'], aura: '#ff9d8f' },
  { id: 'frost', name: 'Frost', file: 'Kappa_Frost', paint: ['#e6f2fa', '#a8dcf5', '#6fa8f0'], aura: '#9fe8ff' },
  { id: 'blue', name: 'Lagoon', file: 'Kappa_Blue', paint: ['#1f6fe0', '#cdeeff', '#ff9a2e'], aura: '#5fd8ff' },
  { id: 'purple', name: 'Orchid', file: 'Kappa_Purple', paint: ['#7b3fc9', '#f3c7ec', '#3fd0b0'], aura: '#c792ff' },
  { id: 'pink', name: 'Hibiscus', file: 'Kappa_Pink', paint: ['#f56fa6', '#fff0dc', '#a58bf0'], aura: '#ff9fd2' },
  { id: 'choco', name: 'Cocoa', file: 'Kappa_Choco', paint: ['#7a4a2c', '#ffd9b0', '#f78fb3'], aura: '#ffb6d3' },
  { id: 'midnight', name: 'Midnight', file: 'Kappa_Midnight', paint: ['#2b2d3a', '#e3a92c', '#c4202c'], aura: '#ff7a5c' },
]

export const dragonNamed = (id: string | null): Dragon => DRAGONS.find((one) => one.id === id) ?? DRAGONS[0]
