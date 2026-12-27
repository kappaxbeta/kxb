import type { Clerk } from './clerk'
import type { View } from './view'
import styles from './writing-page.module.css'

/**
 * The page you write on. One line that wraps: Enter hands it in, the way it
 * sends a message everywhere else. The letters are sixteen pixels, below which
 * an iPhone zooms the whole court in to help.
 */
export function WritingPage({ page, view, text, clerk }: { page: 0 | 1; view: View; text: string; clerk: Clerk }) {
  const { letters, openers } = view.writing
  const used = [...text].length
  return (
    <div className={styles.page}>
      <label htmlFor={`pc-page-${page}`}>{page === 1 ? 'YOUR SECOND EXCUSE' : view.accused?.me ? 'YOUR EXCUSE' : `YOUR EXCUSE FOR ${view.accused?.name ?? 'THEM'}`}</label>
      <textarea
        id={`pc-page-${page}`}
        rows={3}
        value={text}
        placeholder={view.nudge}
        enterKeyHint="send"
        autoComplete="off"
        onChange={(event) => clerk.draft(page, event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          clerk.handIn()
        }}
      />
      <span className={styles.count} data-over={used > letters || undefined}>
        {used}/{letters}
        {letters < 100 && ' · OBJECTION!'}
      </span>
      {/* Gone once there is something on the page: with a keyboard up, the button to hand it in needs the room. */}
      {page === 0 && openers.length > 0 && !text.trim() && (
        <div className={styles.lawyer}>
          <span>YOUR LAWYER WHISPERS</span>
          {openers.map((one) => (
            <button key={one} type="button" onClick={() => clerk.draft(0, `${one} `)}>
              {one}…
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
