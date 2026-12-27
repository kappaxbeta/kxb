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
      <section aria-label="The end">
        <h2 data-won={won || undefined}>{won ? 'EMPEROR' : 'EX-EMPEROR'}</h2>
        <div className={styles.endTalk}>
          <Portrait who={won ? 'steward' : 'cassette'} size={64} />
          <p>{won ? 'Every planet that matters is ours. The rest have sent cards. I am so proud I have rewound this twice.' : 'We won, and it does not feel as good as the brochure said. You built such nice streets. Again? I will bring the snacks.'}</p>
        </div>
        <p>
          {view.clock} on the clock · {view.empires.length} empires · {view.level}
        </p>
        <button type="button" className={styles.main} onClick={() => void desk.leave()}>
          BACK TO THE COVER
        </button>
      </section>
    </div>
  )
}
