import { tongue } from '@kxb/tongue'

export const GERMAN = {
  // The terminal.
  'Xoin market': 'Xoin-Markt',
  Demo: 'Demo',
  'An asset, priced in coins': 'Eine Anlage, in Münzen bezahlt',
  'A second currency': 'Eine zweite Währung',
  coins: 'Münzen',
  'last hour': 'letzte Stunde',
  Purse: 'Geldbeutel',
  Stake: 'Einsatz',
  Profit: 'Gewinn',
  'Real coins. No cash value.': 'Echte Münzen. Kein Geldwert.',
  'Play money. Nothing leaves this screen.': 'Spielgeld. Nichts verlässt diesen Bildschirm.',
  'worth {n}': 'Wert {n}',

  // The desk.
  buy: 'kaufen',
  sell: 'verkaufen',
  'Coins to spend': 'Münzen ausgeben',
  'Xoin to sell': 'Xoin verkaufen',
  'You get': 'Du bekommst',
  Price: 'Preis',
  Fee: 'Gebühr',
  Slippage: 'Slippage',
  '{n} coin': '{n} Münze',
  '{n} coins': '{n} Münzen',
  'Too small. This market takes trades worth {n} coins or more — under that, the fee rounds to a whole coin and you would be paying most of it.':
    'Zu klein. Dieser Markt handelt erst ab {n} Münzen. Darunter wird die Gebühr auf eine ganze Münze aufgerundet, und du würdest fast nur noch Gebühr zahlen.',
  'Enter an amount.': 'Gib einen Betrag ein.',
  'Buy xoin': 'Xoin kaufen',
  'Sell xoin': 'Xoin verkaufen',

  // Refusals: our own, and the ones a space's market sends back.
  'Not enough coins for that.': 'Dafür reichen deine Münzen nicht.',
  'You do not hold that much.': 'So viel hast du nicht.',
  'That does not fit what you are holding.': 'Das passt nicht zu dem, was du hast.',
  'The price moved. Have another look.': 'Der Preis hat sich bewegt. Schau noch einmal hin.',
  'The market was busy. Try again.': 'Auf dem Markt war gerade viel los. Versuch es noch einmal.',
  'This market will not take a trade that size.': 'So einen Betrag nimmt dieser Markt nicht an.',
  'This market is a demo. Nothing here is written down.': 'Dieser Markt ist eine Demo. Hier wird nichts aufgeschrieben.',
  'This market is not attached to a space.': 'Dieser Markt gehört zu keinem Space.',
  'This space has no market.': 'Dieser Space hat keinen Markt.',
  'This space has no market yet.': 'Dieser Space hat noch keinen Markt.',
  'This space does not have the economy switched on.': 'In diesem Space ist die Wirtschaft nicht eingeschaltet.',
  'That is not a size.': 'Das ist kein Betrag.',
  'The trade went through but the market has not reappeared.': 'Der Handel hat geklappt, aber der Markt ist noch nicht wieder da.',
} as const

export const t = tongue(GERMAN)

/** A sentence there is German for. A table of these can be handed to `t.any` safely. */
export type Said = Parameters<typeof t>[0]
