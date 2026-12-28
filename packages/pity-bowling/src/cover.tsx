'use client'

import { t } from './german'

/**
 * The cover: what the game opens on.
 *
 * The lane is already bowling behind it - the camera drifting round the portal
 * at the far end while a demo ball goes into the pocket every few seconds -
 * so the cover is mostly a frame for that. A huge title in rainbow pixel type,
 * one line saying what the joke is, and the buttons. Nothing to read before
 * playing: the controls are one sentence on the next screen.
 */
export function Cover({ onPlay, vrButton }: { onPlay: () => void; vrButton: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(5,2,14,0.75)_80%)] px-6 text-center font-pixel text-white">
      <p className="mb-2 text-sm tracking-[0.4em] text-cyan-200/80 sm:text-base">{t('KXB ARCADE · LANE 1')}</p>
      <h1 className="pity-rainbow pity-float text-[17vw] leading-[0.85] drop-shadow-[0_0_30px_rgba(255,90,220,0.55)] sm:text-[11vw] lg:text-[9rem]">
        PITY
        <br />
        BOWLING
      </h1>
      <p className="mt-5 max-w-md text-lg leading-snug text-fuchsia-100/90 sm:text-2xl">
        {t('throw a gutter ball and the lane feels sorry for you.')}
      </p>
      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onPlay}
          className="pity-glow rounded-full border-2 border-white/80 bg-white/10 px-10 py-3.5 text-3xl backdrop-blur transition-transform hover:scale-105 active:scale-95"
        >
          {t('PLAY')}
        </button>
        {vrButton}
      </div>
      <p className="mt-6 text-xs text-white/45 sm:text-sm">{t('phone, mouse, keyboard or headset')}</p>
    </div>
  )
}

/**
 * The few bits of motion and colour Tailwind has no class for, shared by the
 * cover and the HUD. A plain `<style>` because they are this page's alone and
 * three rules do not earn a place in globals.css.
 */
export function PityStyles() {
  return (
    <style>{`
      .pity-rainbow {
        background: linear-gradient(90deg, #ff4fd8, #ffb04f, #fff36b, #5bff9c, #4fd8ff, #8a6bff, #ff4fd8);
        background-size: 200% 100%;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: pity-hue 4s linear infinite;
      }
      .pity-float { animation: pity-hue 4s linear infinite, pity-float 5s ease-in-out infinite; }
      .pity-glow { box-shadow: 0 0 24px rgba(255, 110, 230, 0.55), inset 0 0 18px rgba(120, 220, 255, 0.35); }
      .pity-pop { animation: pity-pop 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
      @keyframes pity-hue { to { background-position: 200% 0; } }
      @keyframes pity-float { 50% { transform: translateY(-8px); } }
      @keyframes pity-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
      @media (prefers-reduced-motion: reduce) {
        .pity-rainbow, .pity-float, .pity-pop { animation: none; }
      }
    `}</style>
  )
}
