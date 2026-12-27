import { COLOURWAYS, SKY } from './palette'

/**
 * The few bits of type and motion Tailwind has no class for, shared by the
 * cover, the HUD and the card: chrome-sunset lettering, outlined neon
 * lettering, a glow for buttons, a pop for messages, and CRT scanlines.
 *
 * Built from the palette's own colours rather than pity-bowling's rainbow -
 * this is a sunset, not a lane - and a plain `<style>` because they belong to
 * this page alone.
 */
export function GolfStyles() {
  const [pink, cyan, violet] = [COLOURWAYS[0].edge, COLOURWAYS[0].contour, COLOURWAYS[0].grid]
  return (
    <style>{`
      .golf-chrome {
        background: linear-gradient(180deg, ${SKY.sunTop} 0%, ${SKY.glow} 38%, ${pink} 58%, ${violet} 82%, ${cyan} 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        filter: drop-shadow(0 0 18px ${pink}88) drop-shadow(0 4px 0 ${SKY.zenith});
      }
      .golf-outline {
        color: transparent;
        -webkit-text-stroke: 2px ${cyan};
        text-shadow: 0 0 22px ${cyan}aa, 0 0 4px ${cyan};
      }
      .golf-glow { box-shadow: 0 0 26px ${pink}99, inset 0 0 18px ${cyan}55; }
      .golf-panel { background: ${SKY.zenith}b3; box-shadow: inset 0 0 0 1px ${violet}66, 0 0 18px ${violet}33; }
      .golf-float { animation: golf-float 5s ease-in-out infinite; }
      .golf-pop { animation: golf-pop 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
      .golf-fade { animation: golf-fade 3.2s ease-out both; }
      .golf-scan {
        background: repeating-linear-gradient(180deg, transparent 0 3px, ${SKY.zenith}40 3px 4px);
        pointer-events: none;
      }
      @keyframes golf-float { 50% { transform: translateY(-8px) skewX(-8deg); } }
      @keyframes golf-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
      @keyframes golf-fade { 0% { opacity: 0; transform: translateY(8px); } 10%, 75% { opacity: 1; transform: none; } 100% { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        .golf-float, .golf-pop, .golf-fade { animation: none; }
      }
    `}</style>
  )
}
