import { HYPER } from './palette'

/**
 * The bits of type and motion Tailwind has no class for, shared by the HUD
 * and the game-over card: sunset-chrome lettering, a holographic panel, a pop for
 * messages and a fade. A plain `<style>` because they belong to this game
 * alone, built from the palette so the HUD's magenta is the table's.
 */
export function PinballStyles() {
  return (
    <style>{`
      .pinball-chrome {
        background: linear-gradient(180deg, #ffffff 0%, ${HYPER.sun} 22%, ${HYPER.orange} 42%, ${HYPER.magenta} 62%, ${HYPER.violet} 82%, ${HYPER.cyan} 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 14px ${HYPER.magenta}66) drop-shadow(0 3px 0 ${HYPER.ink});
      }
      .pinball-panel {
        background: ${HYPER.ink}b8;
        box-shadow: inset 0 0 0 1px ${HYPER.violet}77, 0 0 22px ${HYPER.violet}44;
        backdrop-filter: blur(6px);
      }
      .pinball-lit { color: ${HYPER.sun}; text-shadow: 0 0 10px ${HYPER.magenta}, 0 0 2px ${HYPER.sun}; }
      .pinball-dim { color: #ffffff2e; }
      .pinball-pop { animation: pinball-pop 0.42s cubic-bezier(0.16, 1, 0.3, 1) both; }
      .pinball-fade { animation: pinball-fade 2.6s ease-out both; }
      .pinball-breathe { animation: pinball-breathe 1.4s ease-in-out infinite; }
      @keyframes pinball-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
      @keyframes pinball-fade { 0% { opacity: 0; transform: translateY(8px) scale(0.9); } 8%, 75% { opacity: 1; transform: none; } 100% { opacity: 0; } }
      @keyframes pinball-breathe { 50% { opacity: 0.45; } }
      @media (prefers-reduced-motion: reduce) {
        .pinball-pop, .pinball-fade, .pinball-breathe { animation: none; }
      }
    `}</style>
  )
}
