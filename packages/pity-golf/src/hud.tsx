'use client'

import { t } from './german'
import { relative } from './pity'
import type { View } from './session'

/**
 * Over the game: where you are, how it is going, and the three buttons.
 *
 * Top left is the hole, par and your strokes, with the pity meter lighting up
 * once the hole starts feeling sorry. Top right: the map, the sound, the
 * card. The middle of the bottom edge is for the one line that matters right
 * now - "BIRDIE", "the hole noticed." - popping in and fading out, keyed on
 * the message's id so the same words twice still pop twice.
 *
 * Padded by the safe-area insets: a phone's notch and home bar are not for
 * reading scores through.
 */

function IconButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`golf-panel pointer-events-auto flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-base transition-transform active:scale-95 ${active ? 'text-cyan-200' : 'text-white/80'}`}
    >
      {children}
    </button>
  )
}

export function Hud({
  view,
  muted,
  onMap,
  onMute,
  onCard,
}: {
  view: View
  muted: boolean
  onMap: () => void
  onMute: () => void
  onCard: () => void
}) {
  const over = view.card.reduce<number>(
    (sum, strokes, index) => (strokes == null ? sum : sum + strokes - view.pars[index]),
    0,
  )
  const firstLook = view.hole === 1 && view.strokes === 0 && view.phase === 'aim'

  return (
    <div className="pointer-events-none absolute inset-0 font-pixel text-white">
      <div className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] flex flex-col gap-1.5">
        <div className="golf-panel rounded-xl px-3.5 py-2">
          <p className="text-xl leading-none sm:text-2xl">
            {t('HOLE')} <span className="text-fuchsia-300">{view.hole}</span>
            <span className="text-white/40">/9</span>
          </p>
          <p className="mt-1 text-sm text-white/70 sm:text-base">
            {t('PAR {par} · STROKE', { par: view.par })} <span className="text-cyan-200">{view.strokes}</span> · {relative(over)}
          </p>
        </div>
        {view.pity > 0 && (
          <div
            key={view.pity}
            className="golf-panel golf-pop flex items-center gap-2 self-start rounded-xl px-3 py-1.5 text-sm"
          >
            <span className="text-orange-300">{t('PITY')}</span>
            <span className="tracking-[0.15em]">
              {Array.from({ length: 4 }, (_, index) => (
                <span key={index} className={index < view.pity ? 'text-fuchsia-300' : 'text-white/20'}>
                  ♥
                </span>
              ))}
            </span>
          </div>
        )}
      </div>

      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex gap-1.5">
        <IconButton label={t('Map of the hole')} active={view.overview} onClick={onMap}>
          {t('MAP')}
        </IconButton>
        <IconButton label={muted ? t('Sound on') : t('Sound off')} active={!muted} onClick={onMute}>
          {muted ? '♪̸' : '♪'}
        </IconButton>
        <IconButton label={t('Scorecard')} onClick={onCard}>
          {t('CARD')}
        </IconButton>
      </div>

      <div className="absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 px-4 text-center">
        {view.message && (
          <p
            key={view.messageId}
            className={`golf-fade ${view.phase === 'sunk' ? 'golf-chrome text-5xl sm:text-6xl' : 'text-xl text-fuchsia-100 sm:text-2xl'}`}
          >
            {view.message}
          </p>
        )}
        {firstLook && (
          <p className="text-sm text-white/55 sm:text-base">
            {t('pull back from the ball and let go · drag elsewhere to look round')}
          </p>
        )}
      </div>
    </div>
  )
}
