import { BARS, HOUSES, NAMES, placeOf } from '../village'
import type { Desk, Desktop } from './desk'
import goods from './goods.module.css'
import styles from './hud.module.css'
import { Window } from './window'

const KEPT = { account: 'Saved with your account.', browser: 'Saved in this browser.', nowhere: 'This browser will not let the village be saved.' } as const
/** What the keys do, how the village works, and the way out. */
export function Menu({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { bars, lively, village } = desktop
  return (
    <Window
      title="about.txt"
      onClose={() => desk.panel('menu')}
      className={goods.panel}
      foot={
        <>
          <button type="button" className={goods.button} aria-pressed={desktop.music} onClick={() => desk.band()}>
            MUSIC {desktop.music ? 'ON' : 'OFF'}
          </button>
          <button type="button" className={goods.button} aria-pressed={desktop.sound} onClick={() => desk.quiet()}>
            SOUND {desktop.sound ? 'ON' : 'OFF'}
          </button>
          <button type="button" className={goods.button} onClick={() => desk.toCover()}>
            BACK TO THE COVER
          </button>
        </>
      }
    >
      <dl className={styles.about}>
        <dt>Walk</dt>
        <dd>WASD or arrows. On a phone, drag anywhere. Tap to do what the first button says.</dd>
        <dt>Jump</dt>
        <dd>Space, or the JUMP button. Press it again in the air for a second one.</dd>
        <dt>Money</dt>
        <dd>Stand by a tree with fruit on it and shake it, then sell the fruit to the vendor, the pink machine on the square. Flowers sell too, neighbours pay when you bring what they wish for, and winning a card fight pays as well.</dd>
        <dt>Garden</dt>
        <dd>Take a seed from your pockets, stand by some grass, plant it. Flowers hum when you walk past. Trees fruit again and again.</dd>
        <dt>House</dt>
        <dd>Sell fruit and flowers to the vendor on the square, and put the bits into your house at the blue board next to it. It starts as a tent.</dd>
        <dt>Post</dt>
        <dd>Write to your neighbours, with a present if you like. They write back after a minute or two. A raised flag on your mailbox means mail.</dd>
        <dt>Club</dt>
        <dd>Down the stairs on the square. Find the switch, then press C to dance, and again for the next dance.</dd>
        <dt>Music</dt>
        <dd>Turn it off with the button below, or N, and put on your own. The village keeps its small noises, and the club keeps its lights.</dd>
        <dt>Friends</dt>
        <dd>Open your gate to get an invitation, and anybody who has it can visit while you are playing. They can scan it, and they need no account.</dd>
        <dt>Build</dt>
        <dd>Buy shapes, then move, stretch, turn and colour them. Shapes that touch can be combined into one sculpture. Anything solid can be stood on, and a platform will cross the sea.</dd>
        <dt>Signal</dt>
        <dd>
          {bars >= 5 ? 'Full. The sky has nothing left to show you, and shows you anyway.' : `Plant, furnish and build outside. The next bar is at ${BARS[bars]}, and the village stands at ${Math.max(lively, 0)}.`}
        </dd>
        <dt>Neighbours</dt>
        <dd>
          Yours is the one next to the mailbox. The others belong to{' '}
          {HOUSES.slice(1)
            .map((house) => NAMES[placeOf(house, village.me.kind).slice(3) as keyof typeof NAMES])
            .join(', ')
            .replace(/, ([^,]*)$/, ' and $1')}
          , who never lock up.
        </dd>
        <dt>Saving</dt>
        <dd>{KEPT[desktop.kept]}</dd>
      </dl>
    </Window>
  )
}
