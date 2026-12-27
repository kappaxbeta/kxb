import type { Locale } from '@/domain/i18n/locale'

/** What a gamepad's buttons do in the café and in the house, for the controls panel. */
export interface DeskPadDict {
  cafe: string
  home: string
  walk: string
  look: string
  /** One button: whatever E would do, and putting things down while building. */
  act: string
  mode: string
  turn: string
  sell: string
  next: string
  before: string
  move: string
  run: string
  buyFloor: string
  openClose: string
  emotes: string
}

const EN: DeskPadDict = {
  cafe: 'The café', home: 'The house', walk: 'Walk', look: 'Look around',
  act: 'Use it, or put it down when building', mode: 'Build, or stop building', turn: 'Turn it', sell: 'Sell it', next: 'Next thing to build', before: 'The thing before',
  move: 'Pick it up and move it', run: 'Run', buyFloor: 'Buy floor', openClose: 'Open or close the café', emotes: 'Emotes',
}
const DE: DeskPadDict = {
  cafe: 'Das Café', home: 'Das Haus', walk: 'Gehen', look: 'Umsehen',
  act: 'Benutzen, beim Bauen hinstellen', mode: 'Bauen an und aus', turn: 'Drehen', sell: 'Verkaufen', next: 'Nächstes Teil', before: 'Voriges Teil',
  move: 'Hochheben und umstellen', run: 'Rennen', buyFloor: 'Boden kaufen', openClose: 'Café öffnen oder schließen', emotes: 'Emotes',
}
const BG: DeskPadDict = {
  cafe: 'Кафенето', home: 'Къщата', walk: 'Ходене', look: 'Оглеждане',
  act: 'Използвай, а при строеж постави', mode: 'Строеж: започни или спри', turn: 'Завърти', sell: 'Продай', next: 'Следващ предмет', before: 'Предишен предмет',
  move: 'Вдигни и премести', run: 'Тичане', buyFloor: 'Купи под', openClose: 'Отвори или затвори кафенето', emotes: 'Емоции',
}
const DICTS: Record<Locale, DeskPadDict> = { en: EN, de: DE, bg: BG }
export const deskPadDict = (locale: Locale): DeskPadDict => DICTS[locale]
