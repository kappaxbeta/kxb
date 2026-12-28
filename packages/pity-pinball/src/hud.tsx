'use client'

import { numeral } from '@kxb/tongue'
import { t } from './german'
import { KINDNESSES, kindnessesLit } from './pity'
import type { View } from './session'
import { WORDS } from './table'

/**
 * Over the glass: the score and the ball, the two words you are spelling,
 * how sorry the machine feels, and the line that matters right now.
 *
 * The backbox display says all of this too, but on a phone held upright the
 * backbox is off the top of the screen - so the HUD carries it, small, and
 * the middle of the screen pops the message in big, keyed on its id so the
 * same words twice still pop twice. Padded by the safe-area insets.
 */

const LETTERS = [...WORDS.left, ...WORDS.right]

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="pinball-panel pointer-events-auto flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-base text-white/80 transition-transform active:scale-95"
    >
      {children}
    </button>
  )
}

export function Hud({
  view,
  muted,
  touch,
  onMute,
}: {
  view: View
  muted: boolean
  touch: boolean
  onMute: () => void
}) {
  const kind = kindnessesLit(view.pity)
  const message = view.message
  return (
    <div
      className="pointer-events-none absolute inset-0 font-pixel text-white"
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top))',
        paddingLeft: 'max(12px, env(safe-area-inset-left))',
        paddingRight: 'max(12px, env(safe-area-inset-right))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="pinball-panel rounded-2xl px-4 py-2.5">
          <div className="pinball-chrome text-3xl leading-none tabular-nums sm:text-4xl">{numeral(view.score)}</div>
          <div className="mt-1.5 flex gap-3 text-xs tracking-[0.2em] text-white/70 sm:text-sm">
            <span>
              BALL {view.ball}/{view.balls}
            </span>
            <span className={view.multiplier > 1 ? 'pinball-lit' : undefined}>{view.multiplier}X</span>
            {view.hyperwave > 0 && <span className="pinball-lit pinball-breathe">HYPERWAVE {view.hyperwave}</span>}
            {view.saving && <span className="text-emerald-300">{t('SAVE')}</span>}
          </div>
          <div className="mt-1.5 flex gap-[0.2em] text-base tracking-[0.15em] sm:text-lg" aria-label={t('Letters')}>
            {LETTERS.map((letter, index) => (
              <span
                key={index}
                className={`${view.letters[index] ? 'pinball-lit' : 'pinball-dim'} ${index === WORDS.left.length ? 'ml-2' : ''}`}
              >
                {letter}
              </span>
            ))}
            {view.sunLit && <span className="pinball-lit pinball-breathe ml-2">☀</span>}
          </div>
          {view.pity > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] tracking-[0.12em]" aria-label={t('What the machine is doing for you')}>
              {KINDNESSES.map((name, index) =>
                kind[index] ? (
                  <span key={name} className="rounded-full border border-amber-300/50 px-1.5 py-0.5 text-amber-200">
                    {t(name)}
                  </span>
                ) : null,
              )}
            </div>
          )}
        </div>
        <IconButton label={t(muted ? 'Sound on' : 'Sound off')} onClick={onMute}>
          {muted ? '🔇' : '🔊'}
        </IconButton>
      </div>

      {message && view.phase !== 'over' && (
        <div key={message.id} className="pinball-fade absolute inset-x-0 top-[38%] text-center">
          <div className="pinball-chrome text-4xl sm:text-6xl">{message.text}</div>
          {message.sub && <div className="mt-2 text-xs tracking-[0.25em] text-cyan-100/90 sm:text-sm">{message.sub}</div>}
        </div>
      )}

      {view.inLane && (
        <div className="pinball-breathe absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] text-center text-xs tracking-[0.25em] text-amber-100 sm:text-sm">
          {/* Names the arrows on a keyboard: the flippers are on ← and →, and
              a hint that only says SPACE left people thinking they were not. */}
          {t(touch ? 'HOLD TO PULL · LET GO TO LAUNCH' : 'HOLD ↓ OR SPACE TO PULL · ← → FLIP')}
        </div>
      )}
      {!view.inLane && view.phase === 'play' && touch && (
        <div className="absolute inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] flex justify-between px-6 text-xs tracking-[0.3em] text-white/30">
          <span>{t('◀ FLIP')}</span>
          <span>{t('FLIP ▶')}</span>
        </div>
      )}
    </div>
  )
}
