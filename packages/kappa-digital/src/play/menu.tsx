import { t } from '../german'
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
      title={t('about.txt')}
      onClose={() => desk.panel('menu')}
      className={goods.panel}
      foot={
        <>
          <button type="button" className={goods.button} aria-pressed={desktop.music} onClick={() => desk.band()}>
            {desktop.music ? t('MUSIC ON') : t('MUSIC OFF')}
          </button>
          <button type="button" className={goods.button} aria-pressed={desktop.sound} onClick={() => desk.quiet()}>
            {desktop.sound ? t('SOUND ON') : t('SOUND OFF')}
          </button>
          <button type="button" className={goods.button} onClick={() => desk.toCover()}>
            {t('BACK TO THE COVER')}
          </button>
        </>
      }
    >
      <dl className={styles.about}>
        <dt>{t('Walk')}</dt>
        <dd>{t('WASD or arrows. On a phone, drag anywhere. Tap to do what the first button says.')}</dd>
        <dt>{t('Jump')}</dt>
        <dd>{t('Space, or the JUMP button. Press it again in the air for a second one.')}</dd>
        <dt>{t('Money')}</dt>
        <dd>{t('Stand by a tree with fruit on it and shake it, then sell the fruit to the vendor, the pink machine on the square. Flowers sell too, neighbours pay when you bring what they wish for, and winning a card fight pays as well.')}</dd>
        <dt>{t('Garden')}</dt>
        <dd>{t('Take a seed from your pockets, stand by some grass, plant it. Flowers hum when you walk past. Trees fruit again and again.')}</dd>
        <dt>{t('House')}</dt>
        <dd>{t('Sell fruit and flowers to the vendor on the square, and put the bits into your house at the blue board next to it. It starts as a tent.')}</dd>
        <dt>{t('Post')}</dt>
        <dd>{t('Write to your neighbours, with a present if you like. They write back after a minute or two. A raised flag on your mailbox means mail.')}</dd>
        <dt>{t('Club')}</dt>
        <dd>{t('Down the stairs on the square. Find the switch, then press C to dance, and again for the next dance.')}</dd>
        <dt>{t('Music')}</dt>
        <dd>{t('Turn it off with the button below, or N, and put on your own. The village keeps its small noises, and the club keeps its lights.')}</dd>
        <dt>{t('Friends')}</dt>
        <dd>{t('Open your gate to get an invitation, and anybody who has it can visit while you are playing. They can scan it, and they need no account.')}</dd>
        <dt>{t('Build')}</dt>
        <dd>{t('Buy shapes, then move, stretch, turn and colour them. Shapes that touch can be combined into one sculpture. Anything solid can be stood on, and a platform will cross the sea.')}</dd>
        <dt>{t('Signal')}</dt>
        <dd>
          {bars >= 5 ? t('Full. The sky has nothing left to show you, and shows you anyway.') : t('Plant, furnish and build outside. The next bar is at {next}, and the village stands at {now}.', { next: BARS[bars], now: Math.max(lively, 0) })}
        </dd>
        <dt>{t('Neighbours')}</dt>
        <dd>
          {t('Yours is the one next to the mailbox. The others belong to {names}, who never lock up.', {
            names: HOUSES.slice(1)
              .map((house) => NAMES[placeOf(house, village.me.kind).slice(3) as keyof typeof NAMES])
              .join(', ')
              .replace(/, ([^,]*)$/, ` ${t('and')} $1`),
          })}
        </dd>
        <dt>{t('Saving')}</dt>
        <dd>{t(KEPT[desktop.kept])}</dd>
      </dl>
    </Window>
  )
}
