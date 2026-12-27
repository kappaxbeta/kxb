/**
 * Kay's characters as the studio casts them: a body, and the paints it comes in.
 *
 * Out of `scene.ts` because it changes on another clock - a new month of
 * characters is a line here and nothing at all there. Still written out by hand
 * rather than read off the catalogue, for the reason `STUDIO_RIGGED` gives; the
 * test beside it holds the two together.
 */
const painted = (pack: string, cast: Readonly<Record<string, string>>): string[] =>
  Object.entries(cast).flatMap(([body, paints]) => [
    `${pack}/${body}`,
    ...paints.split(' ').map((paint) => `${pack}/${body}_${paint}`),
  ])

/** Only the paints: these eleven bodies were on the studio's list before they had any. */
const repainted = (pack: string, cast: Readonly<Record<string, string>>): string[] =>
  painted(pack, cast).filter((look) => !(look.slice(pack.length + 1) in cast))

export const KAYKIT_CAST: readonly string[] = [
  ...repainted('adventurers', {
    Knight: 'Amber Crimson Green',
    Barbarian: 'Copper Grizzly Polar',
    Barbarian_Large: 'Copper Grizzly Polar',
    Druid: 'Autumn Honey Stone',
    Engineer: 'Blue Brass Silver',
    Mage: 'Gold Olive Orange',
    Ranger: 'Amber Olive Rust',
    Rogue: 'Blue Plum Red',
    Rogue_Hooded: 'Blue Plum Red',
  }),
  ...repainted('kappa', {
    Monster: 'Blue Orange Pink',
    MonsterCostume: 'Blue Orange Pink',
  }),
  ...painted('skeletons', {
    Golem: 'Crimson',
    Mage: 'Crimson',
    Minion: 'Crimson',
    Necromancer: 'Crimson',
    Rogue: 'Crimson',
    Warrior: 'Crimson',
  }),
  ...painted('mystery', {
    ActionFigure: 'Arctic Desert',
    Animatronic: 'Coral',
    AnimatronicCreepy: 'Coral',
    BlackKnight: 'Silver',
    Caveman: 'Berry Snow',
    Clanker: 'Olive',
    Clown: 'Grape Mime',
    Driver: 'Sand',
    FrostGolem: 'Lava Moss',
    HelperA: 'Blue Red',
    HelperB: 'Blue Red',
    Hiker: 'Red',
    Ninja: 'Blue Green White',
    OrcRaider: 'Frost',
    Paladin: 'Green Helmet Helmet_Green',
    ProtagonistA: 'Mint Sunny',
    ProtagonistB: 'Mint Sunny',
    RobotOne: 'Blue',
    RobotTwo: 'Blue',
    SpaceRanger: 'Cobalt Crimson Flight Flight_Cobalt Flight_Crimson',
    Superhero: 'White',
    Survivalist: 'Dusk Winter',
    Tiefling: 'Blue',
    Vampire: 'Emerald Violet',
    Werewolf: 'Blue',
    WerewolfMan: 'Blue',
    Witch: 'Blue',
  }),
]
