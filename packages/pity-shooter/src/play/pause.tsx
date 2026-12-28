'use client'

import { t } from '../german'

/** The mouse has been let go. Alone, everything has stopped; with other people in it, nothing has. */
export function Pause({ stopped, onBack, onLeave }: { stopped: boolean; onBack: () => void; onLeave: () => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#03020c]/60 p-4 font-pixel text-white">
      <div className="text-center" role="dialog" aria-label={stopped ? t('Paused') : t('Mouse let go')}>
        <h2 className="text-5xl">{stopped ? t('PAUSED') : t('STILL GOING')}</h2>
        <p className="mt-2 text-lg text-white/80">{stopped ? t('They are all waiting for you.') : t('They have not stopped for you.')}</p>
        <div className="mt-5 flex justify-center gap-2.5 text-lg">
          <button
            type="button"
            autoFocus
            onClick={onBack}
            className="rounded-full bg-cyan-300 px-6 py-2.5 text-[#03020c] transition-transform active:scale-95"
          >
            {t('GO ON')}
          </button>
          <button type="button" onClick={onLeave} className="rounded-full bg-white/15 px-6 py-2.5 transition-transform active:scale-95">
            {t('LEAVE')}
          </button>
        </div>
      </div>
    </div>
  )
}
