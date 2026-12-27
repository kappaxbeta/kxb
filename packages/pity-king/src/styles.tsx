import { HOLO } from './palette'

/**
 * The few bits of type and motion Tailwind has no class for, shared by the
 * HUD and the card: holographic lettering, a panel, a pop and a fade for
 * messages. A plain `<style>` because they belong to this game alone - the
 * golf course's versions are a sunset, these are the tower's neon.
 */
export function KingStyles() {
  return (
    <style>{`
      .king-holo {
        background: linear-gradient(180deg, #fff 0%, ${HOLO.cyan} 30%, ${HOLO.violet} 60%, ${HOLO.pink} 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 16px ${HOLO.pink}99) drop-shadow(0 3px 0 ${HOLO.void});
      }
      .king-gold {
        background: linear-gradient(180deg, #fff 0%, ${HOLO.gold} 45%, ${HOLO.orange} 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 18px ${HOLO.gold}99) drop-shadow(0 4px 0 ${HOLO.void});
      }
      .king-panel { background: ${HOLO.deep}b8; box-shadow: inset 0 0 0 1px ${HOLO.violet}77, 0 0 18px ${HOLO.violet}33; }
      .king-pop { animation: king-pop 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
      .king-fade { animation: king-fade 3.2s ease-out both; }
      @keyframes king-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
      @keyframes king-fade { 0% { opacity: 0; transform: translateY(8px); } 10%, 75% { opacity: 1; transform: none; } 100% { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        .king-pop, .king-fade { animation: none; }
      }
    `}</style>
  )
}
