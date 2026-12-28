'use client'

import type { Game } from './game'
import { t } from './german'
import { position, settled, sheet } from './score'

/**
 * What a screen player reads: the sheet in a strip, the lane's last word, and
 * how to bowl. DOM, laid over the canvas, `pointer-events-none` everywhere but
 * the buttons so a flick that starts on top of the HUD still reaches the lane.
 *
 * Sized for a phone first. Ten frames in a row is the widest thing here, and
 * it fits a 360-pixel screen at the small size; the rest is two short lines.
 */

const TONE: Record<NonNullable<Game['message']>['tone'], string> = {
  strike: 'text-5xl sm:text-7xl pity-rainbow',
  spare: 'text-4xl sm:text-6xl text-[#7affe0]',
  pity: 'text-2xl sm:text-4xl text-[#ffb3f0]',
  count: 'text-3xl sm:text-5xl text-white',
  final: 'text-4xl sm:text-6xl pity-rainbow',
}

export function Hud({
  game,
  spin,
  onRestart,
  vrButton,
}: {
  game: Game
  spin: number
  onRestart: () => void
  vrButton: React.ReactNode
}) {
  const frames = sheet(game.rolls)
  const at = position(game.rolls)
  const total = settled(game.rolls)
  const showMessage = game.message && game.phase !== 'ready'

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 font-pixel text-white sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <ol className="flex gap-[3px] rounded-lg border border-white/15 bg-black/40 p-1.5 backdrop-blur sm:gap-1">
          {frames.map((frame, index) => (
            <li
              key={index}
              className={`flex w-[26px] flex-col items-center rounded-[4px] border sm:w-10 ${
                !at.over && at.frame === index ? 'border-white bg-white/15' : 'border-cyan-200/30'
              } ${index === 9 ? 'w-[34px] sm:w-14' : ''}`}
            >
              <span className="h-4 text-[11px] leading-4 text-fuchsia-200 sm:h-5 sm:text-sm">
                {frame.marks.join(' ') || ' '}
              </span>
              <span className="h-5 text-sm leading-5 sm:h-7 sm:text-xl">{frame.total ?? ' '}</span>
            </li>
          ))}
          <li className="flex w-9 flex-col items-center justify-center rounded-[4px] border border-fuchsia-300/60 sm:w-14">
            <span className="text-lg sm:text-2xl">{total}</span>
          </li>
        </ol>
        {vrButton}
      </div>

      <div className="flex flex-1 items-start justify-center pt-[12vh]">
        {showMessage && (
          <p key={game.rolls.length} className={`pity-pop text-center drop-shadow-[0_0_18px_rgba(255,120,240,0.6)] ${TONE[game.message!.tone]}`}>
            {game.message!.text}
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-2 pb-12 text-center sm:pb-0">
        {game.phase === 'over' ? (
          <button
            type="button"
            onClick={onRestart}
            className="pointer-events-auto rounded-full border border-white/40 bg-white/10 px-7 py-3 text-2xl backdrop-blur hover:bg-white/20"
          >
            {t('bowl again')}
          </button>
        ) : (
          <>
            {game.pity && game.phase === 'ready' && (
              <p className="rounded-full bg-fuchsia-500/25 px-3 py-1 text-base text-fuchsia-100">{t('bumpers up - just this once')}</p>
            )}
            <p className="max-w-md text-sm leading-snug text-white/70 sm:text-base">
              {t('drag to line up · flick up to bowl · curve the flick to hook')}
            </p>
            <p className="hidden text-xs text-white/40 sm:block">
              {t('keys: ← → line up · A D hook{spin} · space bowls', { spin: spin !== 0 ? ` (${spin > 0 ? '→' : '←'} ${Math.abs(spin).toFixed(1)})` : '' })}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
