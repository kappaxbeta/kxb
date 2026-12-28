'use client'

import type { Look } from './camera-rig'
import { numeral } from '@kxb/tongue'
import { t } from './german'
import { GIMME_AT } from './pity'
import type { View } from './session'

/**
 * Over the game: where you are, how it is going, and the three buttons.
 *
 * Top left: the tower, the score and the bonus draining, with the pity meter
 * lighting up once the king starts feeling sorry. Top right: flat or deep,
 * the sound, the card. Bottom middle, the one line that matters right now -
 * "the king noticed.", "LONG LIVE YOU" - popping in and fading out, keyed on
 * the message's id so the same words twice still pop twice. On the first
 * tower, before you have moved, how to play.
 *
 * Padded by the safe-area insets, and raised clear of the touch pad on a phone.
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
      className={`king-panel pointer-events-auto flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-base transition-transform active:scale-95 ${active ? 'text-cyan-200' : 'text-white/80'}`}
    >
      {children}
    </button>
  )
}

export function Hud({
  view,
  look,
  muted,
  onLook,
  onMute,
  onCard,
}: {
  view: View
  look: Look
  muted: boolean
  onLook: () => void
  onMute: () => void
  onCard: () => void
}) {
  const big = view.phase === 'clear'
  return (
    <div className="pointer-events-none absolute inset-0 font-pixel text-white">
      <div className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] flex flex-col gap-1.5">
        <div className="king-panel rounded-xl px-3.5 py-2">
          <p className="text-xl leading-none sm:text-2xl">
            {t('TOWER')} <span className="text-fuchsia-300">{view.tower}</span>
            <span className="text-white/40">/{view.towers}</span>
          </p>
          <p className="mt-1 text-sm text-white/70 sm:text-base">
            {t('SCORE')} <span className="text-cyan-200">{numeral(view.score)}</span> · BONUS{' '}
            <span className="text-amber-200">{view.bonus}</span>
          </p>
        </div>
        {view.falls > 0 && (
          <div key={view.falls} className="king-panel king-pop flex items-center gap-2 self-start rounded-xl px-3 py-1.5 text-sm">
            <span className="text-orange-300">{t('PITY')}</span>
            <span className="tracking-[0.15em]">
              {Array.from({ length: GIMME_AT - 1 }, (_, index) => (
                <span key={index} className={index < view.falls ? 'text-fuchsia-300' : 'text-white/20'}>
                  ♥
                </span>
              ))}
            </span>
          </div>
        )}
        {view.prism && <div className="king-panel king-pop self-start rounded-xl px-3 py-1.5 text-sm text-cyan-200">{t('PRISM')}</div>}
      </div>

      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex gap-1.5">
        <IconButton label={t(look === '3d' ? 'Look flat' : 'Look deep')} active={look === '3d'} onClick={onLook}>
          {look === '3d' ? '3D' : '2D'}
        </IconButton>
        <IconButton label={t(muted ? 'Sound on' : 'Sound off')} active={!muted} onClick={onMute}>
          {muted ? '♪̸' : '♪'}
        </IconButton>
        <IconButton label={t('Scorecard')} onClick={onCard}>
          {t('CARD')}
        </IconButton>
      </div>

      <div className="absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 px-4 text-center [@media(pointer:coarse)]:bottom-36">
        {view.message && (
          <p
            key={view.messageId}
            className={`king-fade ${big ? 'king-gold text-5xl sm:text-6xl' : 'text-xl text-fuchsia-100 sm:text-2xl'}`}
          >
            {t.any(view.message)}
          </p>
        )}
        {view.fresh && view.phase === 'play' && (
          <p className="text-sm text-white/55 sm:text-base">
            <span className="[@media(pointer:coarse)]:hidden">{t('← → run · ↑ ↓ climb · space jump ·')} </span>
            {t('reach the crown')}
          </p>
        )}
      </div>
    </div>
  )
}
