/** What the sky looks like in each of the three acts. */
export interface Look {
  /** Top to horizon. */
  sky: readonly string[]
  /** The disc, top to bottom. */
  disc: readonly string[]
  glow: string
  cloud: string
  floor: 'tiles' | 'water' | 'grid'
  floorDark: string
  floorLight: string
}

export const LOOKS: readonly Look[] = [
  {
    sky: ['#170a38', '#43208a', '#b04bc4', '#ff8fb4'],
    disc: ['#fff0b8', '#ffb27a', '#ff5fa8', '#b044e0'],
    glow: 'rgba(255, 143, 180, 0.55)',
    cloud: 'rgba(255, 190, 224, 0.5)',
    floor: 'tiles',
    floorDark: '#2a1157',
    floorLight: '#ff8fce',
  },
  {
    sky: ['#071034', '#173a86', '#3f7fd6', '#8be8ea'],
    disc: ['#ffffff', '#c9fff0', '#7fd8ff', '#8b8cff'],
    glow: 'rgba(141, 255, 216, 0.45)',
    cloud: 'rgba(190, 240, 255, 0.45)',
    floor: 'water',
    floorDark: '#0c1c55',
    floorLight: '#8dffd8',
  },
  {
    sky: ['#24073a', '#7a1a6b', '#f0476f', '#ffc46b'],
    disc: ['#fff6cf', '#ffd667', '#ff8a4d', '#ff3e86'],
    glow: 'rgba(255, 196, 107, 0.6)',
    cloud: 'rgba(255, 170, 140, 0.5)',
    floor: 'grid',
    floorDark: '#2b0a44',
    floorLight: '#ffb06b',
  },
]
