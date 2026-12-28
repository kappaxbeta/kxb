import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // On the cover.
  'KXB ARCADE · LANE 1': 'KXB ARCADE · BAHN 1',
  'throw a gutter ball and the lane feels sorry for you.': 'wirf in die Rinne, und die Bahn hat Mitleid mit dir.',
  PLAY: 'SPIELEN',
  'phone, mouse, keyboard or headset': 'Handy, Maus, Tastatur oder Headset',
  'Enter VR': 'In VR spielen',
  'The headset did not start a session.': 'Das Headset hat keine Sitzung gestartet.',

  // How to bowl.
  'drag to line up · flick up to bowl · curve the flick to hook': 'ziehen zum Ausrichten · hochwischen zum Werfen · im Bogen für Effet',
  'keys: ← → line up · A D hook{spin} · space bowls': 'Tasten: ← → ausrichten · A D Effet{spin} · Leertaste wirft',
  'Step along the line': 'An der Linie entlang',
  Spin: 'Effet',
  Bowl: 'Werfen',
  'Spin left': 'Effet links',
  'Spin right': 'Effet rechts',

  // On the sheet.
  'bumpers up - just this once': 'Banden hoch - nur dieses eine Mal',
  'BUMPERS UP': 'BANDEN HOCH',
  'pity taken: {n}': 'Mitleid bekommen: {n}',
  '1 pin': '1 Pin',
  '{n} pins': '{n} Pins',
  '{total} · no pity taken': '{total} · ganz ohne Mitleid',
  '{total} · 1 pity ball': '{total} · 1 Mitleidswurf',
  '{total} · {n} pity balls': '{total} · {n} Mitleidswürfe',
  'bowl again': 'noch einmal',

  // What the lane says when you take nothing.
  'aww. bumpers up.': 'ooch. Banden hoch.',
  'the lane felt that one. bumpers up.': 'das hat die Bahn gespürt. Banden hoch.',
  'nobody saw. bumpers up.': 'hat keiner gesehen. Banden hoch.',
  'the pins are rooting for you. bumpers up.': 'die Pins drücken dir die Daumen. Banden hoch.',
  'pity granted.': 'Mitleid gewährt.',
  'we have all been there. bumpers up.': 'kennen wir alle. Banden hoch.',
  'honestly? brave. bumpers up.': 'ganz ehrlich? mutig. Banden hoch.',
} as const

export const t = tongue(GERMAN)
