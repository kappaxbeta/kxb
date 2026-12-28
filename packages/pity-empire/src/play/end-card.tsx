import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { Portrait } from './portrait'
import type { View } from './view'

/** How it ended. Losing is apologised for. */
export function EndCard({ view, desk }: { view: View; desk: Desk }) {
  if (!view.winner && view.alive) return null
  const won = view.winner?.mine ?? false
  return (
    <div className={styles.end}>
      <section aria-label={t('The end')}>
        <h2 data-won={won || undefined}>{won ? t('EMPEROR') : t('EX-EMPEROR')}</h2>
        <div className={styles.endTalk}>
          <Portrait who={won ? 'steward' : 'cassette'} size={64} />
          <p>{won ? t('Every planet that matters is ours. The rest have sent cards. I am so proud I have rewound this twice.') : t('We won, and it does not feel as good as the brochure said. You built such nice streets. Again? I will bring the snacks.')}</p>
        </div>
        <p>
          {t('{clock} on the clock · {n} empires · {level}', { clock: view.clock, n: view.empires.length, level: t(view.level) })}
        </p>
        <button type="button" className={styles.main} onClick={() => void desk.leave()}>
          {t('BACK TO THE COVER')}
        </button>
      </section>
    </div>
  )
}
