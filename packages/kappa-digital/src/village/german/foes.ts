import type { Rival } from '@kxb/pity-deck/rivals'
import type { Who } from '../state'

/** The neighbours at the card table, in German: what they call their turns, in the order of ../foes, and what they say. */
export const GERMAN_FOES: Record<Who, { turns: readonly string[]; talk: Rival['talk'] }> = {
  dragon: {
    turns: ['Kleines Feuer', 'Liest die Anleitung', 'Etwas größeres Feuer'],
    talk: {
      hello: 'Ich sollte dich warnen, ich bin ein Drache. Ich habe ein Zertifikat.',
      again: 'Noch mal? Ich habe gerade erst meine Augenbrauen gelöscht.',
      low: 'Bitte beachte, dass ich ab jetzt ironisch kämpfe.',
      beaten: 'Gut gekämpft. Ich werde allen erzählen, dass es unentschieden war.',
      sorry: ['Das war knapp! Hier, das hast du verloren. Es lag in meinem Deck.', 'Oh nein. War das zu viel Feuer? Es ist immer zu viel Feuer.', 'Mir geht es furchtbar. Nimm eine gute. Nimm die gute!'],
    },
  },
  turtle: {
    turns: ['Einwahl', 'Geht nach drinnen', 'Kommt wieder raus'],
    talk: {
      hello: 'Ich greife mit 56 Kilobit pro Sekunde an. Bitte bleib dran.',
      again: 'Verbinde neu. Verbinde neu. Hallo.',
      low: 'Auf meinem Panzer ist Garantie. Auf mir nicht.',
      beaten: 'Verbindung vom besseren Ende getrennt.',
      sorry: ['Du hattest mich fast. Ich hätte es fast gemerkt.', 'Ich bin so langsam, und trotzdem. Es tut mir leid.', 'Das war vorbei, bevor ich fertig geladen hatte. Bitte nimm das hier.'],
    },
  },
  butterfly: {
    turns: ['Flattern', 'Glitzer in die Augen', 'Trinkt ein Schlückchen'],
    talk: {
      hello: 'Ich wiege vier Gramm und habe noch nie die Beherrschung verloren. Bis jetzt!',
      again: 'Oh toll, noch mehr von dir! Ich habe mich schon ein bisschen gedehnt.',
      low: 'Das war mein Lieblingsflügel!',
      beaten: 'Du hast gewonnen! Dafür löse ich einen Sturm aus, irgendwo weit weg.',
      sorry: ['So knapp! Und wie du geglänzt hast.', 'Oje. War es der Glitzer? Der kommt überallhin.', 'Du armes Ding. Vier Gramm! Hier, nimm mein ganzes Mitgefühl.'],
    },
  },
  cowgirl: {
    turns: ['Lasso', 'Verteilt Flyer', 'Zwölf Uhr mittags'],
    talk: {
      hello: 'Dieses Dorf ist zu klein für uns beide. Es misst ungefähr vierzig Meter.',
      again: 'Wieder im Sattel, Partner? Ich hab kein Pferd. Es ist ein Stuhl.',
      low: 'Na, da brat mir doch einer eine Diskette.',
      beaten: 'Schnellste Hände im Westen. Angeblich ist das hier der Westen.',
      sorry: ['Knappe Sache, Partner. Hut ab.', 'Mist. Das war wohl ein bisschen forsch von mir.', 'Partner, das war ein Rodeo, und du warst der Stier. Nimm das hier, bitte.'],
    },
  },
}
