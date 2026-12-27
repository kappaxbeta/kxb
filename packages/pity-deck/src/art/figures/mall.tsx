import { Feelings, type Mood } from '../feelings'
import { PAINT } from '../ink'

/** A plastic palm in a shiny pot. The pot has the feelings. */
export function Palm({ mood }: { mood: Mood }) {
  return (
    <>
      <path fill={PAINT.gold} d="M90 126c4-22 2-40-6-58l14-4c10 20 12 40 12 62z" />
      <path d="M91 108l19 2M91 92l17-1M87 78l15-5" />
      <g fill={PAINT.mint}>
        <path d="M92 66C70 40 40 42 22 66c24-8 46-8 70 0z" />
        <path d="M92 66C64 62 42 78 38 108c14-22 30-34 54-42z" />
        <path d="M94 66c22-28 54-28 74-6-26-6-48-4-74 6z" />
        <path d="M94 66c30-4 52 10 58 40-16-22-34-34-58-40z" />
        <path d="M92 66C84 40 92 18 114 8c-4 22-8 38-22 58z" />
        <path d="M92 66C80 48 66 24 72 10c14 14 22 34 20 56z" />
      </g>
      <circle cx="84" cy="74" r="8" fill={PAINT.sunset} />
      <circle cx="100" cy="76" r="8" fill={PAINT.sunset} />
      <path fill={PAINT.pink} d="M52 126h96l-12 62H64z" />
      <path fill={PAINT.pearl} d="M46 118h108v14H46z" />
      <Feelings x={100} y={156} size={0.95} mood={mood} />
    </>
  )
}

/** A vending machine whose window is where its face is. */
export function Vending({ mood }: { mood: Mood }) {
  return (
    <>
      <path fill={PAINT.violet} d="M42 12h108l10 10v162H52l-10-10z" />
      <path fill={PAINT.pink} d="M42 12h108v162H42z" />
      <path fill={PAINT.dark} d="M52 40h66v84H52z" />
      <path stroke="#5ce1ff" strokeWidth={2} d="M52 96h66M52 68h66" opacity=".5" />
      <g strokeWidth={2}>
        <path fill={PAINT.gold} d="M58 104h10v18H58z" />
        <path fill={PAINT.mint} d="M74 104h10v18H74z" />
        <path fill={PAINT.aqua} d="M90 104h10v18H90z" />
        <path fill={PAINT.sunset} d="M105 104h9v18h-9z" />
      </g>
      <Feelings x={85} y={68} size={0.92} mood={mood} ink="#f7efff" />
      <path fill={PAINT.chrome} d="M126 40h18v30h-18z" />
      <path strokeWidth={4} d="M130 80h.1M140 80h.1M130 90h.1M140 90h.1M130 100h.1M140 100h.1" />
      <path strokeWidth={5} d="M129 114h12" />
      <path fill={PAINT.dark} d="M54 138h64v24H54z" />
      <path fill={PAINT.pearl} d="M50 18h92v14H50z" />
      <path strokeWidth={3} d="M62 25h20M90 25h12M110 25h22" />
      <path fill={PAINT.dark} d="M50 174h14v12H50zM130 174h14v12h-14z" />
    </>
  )
}

/** A marble bust on half a column, wearing sunglasses pushed up. */
export function Bust({ mood }: { mood: Mood }) {
  return (
    <>
      <path fill={PAINT.chrome} d="M46 176h108v14H46zM56 162h88v14H56z" />
      <path fill={PAINT.marble} d="M38 162c2-26 22-34 42-38v-22h40v22c20 4 40 12 42 38z" />
      <path stroke="#a99bd6" strokeWidth={2.4} d="M62 152c10-10 22-14 30-14M140 150c-8-8-16-10-24-11" />
      <path fill={PAINT.marble} d="M62 66c0-34 76-34 76 0 0 32-10 54-38 54S62 98 62 66z" />
      <g fill={PAINT.marble}>
        <circle cx="66" cy="46" r="12" />
        <circle cx="82" cy="34" r="13" />
        <circle cx="101" cy="29" r="13" />
        <circle cx="120" cy="34" r="13" />
        <circle cx="135" cy="46" r="12" />
        <circle cx="61" cy="62" r="9" />
        <circle cx="140" cy="62" r="9" />
      </g>
      <path d="M78 33c2-4 6-5 9-2M98 27c2-4 6-5 9-2M117 33c2-4 6-5 9-2" strokeWidth={2.4} />
      <path fill={PAINT.sunset} d="M64 46h32l-3 13H72c-5 0-7-6-8-13zM104 46h32c-1 7-3 13-8 13h-21z" />
      <path strokeWidth={4} d="M96 48h8" />
      <path d="M100 76l-4 11h7" strokeWidth={2.8} />
      <Feelings x={100} y={84} size={0.86} mood={mood} />
      <path stroke="#ff9bd0" strokeWidth={2.4} d="M118 98l6 8-4 7M80 132l-6 10 5 6" />
    </>
  )
}
