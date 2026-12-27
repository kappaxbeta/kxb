import {
  APPROACH_Y, BACK_END, DECK, GUTTER_OUT, LANE_HALF, PIN_R, PIT, RACK,
} from './lane'

/**
 * The rainbow lane, drawn in lane widths (see `laneSpace` in ./view).
 *
 * The colour runs *along* the lane, a full spectrum from the foul line to the
 * pins, and drifts toward the pins over time - so the whole surface seems to
 * be flowing the way the ball is about to go. Over it go the things that make
 * it a lane and not a gradient: thirty-nine boards, the oil's gloss on the
 * front two thirds, the arrows, and the lighter maple of the pin deck.
 */

const BOARDS = 39
const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${((h % 360) + 360) % 360}, ${s}%, ${l}%, ${a})`

function approach(ctx: CanvasRenderingContext2D) {
  const bottom = APPROACH_Y - 0.25
  ctx.fillStyle = '#1a1030'
  ctx.fillRect(-LANE_HALF, bottom, LANE_HALF * 2, -bottom)
  // Approach dots, where a bowler lines up their feet.
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  for (const y of [-0.12, -0.42]) {
    for (const board of [3, 8, 11, 14, 20, 26, 29, 32, 37]) {
      ctx.beginPath()
      ctx.arc(-LANE_HALF + (board / BOARDS) * LANE_HALF * 2, y, 0.008, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function surface(ctx: CanvasRenderingContext2D, t: number) {
  const flow = -t * 45
  const g = ctx.createLinearGradient(0, 0, 0, PIT)
  for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, hsl(flow + i * 30, 92, 62))
  ctx.fillStyle = g
  ctx.fillRect(-LANE_HALF, 0, LANE_HALF * 2, PIT)

  // Depth across the width: the centre catches the light, the edges fall off.
  const across = ctx.createLinearGradient(-LANE_HALF, 0, LANE_HALF, 0)
  across.addColorStop(0, 'rgba(10,0,30,0.45)')
  across.addColorStop(0.18, 'rgba(10,0,30,0.12)')
  across.addColorStop(0.5, 'rgba(255,255,255,0.08)')
  across.addColorStop(0.82, 'rgba(10,0,30,0.12)')
  across.addColorStop(1, 'rgba(10,0,30,0.45)')
  ctx.fillStyle = across
  ctx.fillRect(-LANE_HALF, 0, LANE_HALF * 2, PIT)

  // Boards.
  ctx.lineWidth = 0.0025
  for (let i = 1; i < BOARDS; i++) {
    const x = -LANE_HALF + (i / BOARDS) * LANE_HALF * 2
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(20,0,40,0.22)' : 'rgba(20,0,40,0.1)'
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, PIT)
    ctx.stroke()
  }
}

/** The oil: glossy on the front of the lane, a travelling glint across it. */
function oil(ctx: CanvasRenderingContext2D, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, BACK_END)
  g.addColorStop(0, 'rgba(255,255,255,0.2)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(-LANE_HALF, 0, LANE_HALF * 2, BACK_END)

  const y = ((t * 0.55) % 1.6) * BACK_END - 0.4
  const glint = ctx.createLinearGradient(-LANE_HALF, y - 0.35, LANE_HALF, y + 0.35)
  glint.addColorStop(0, 'rgba(255,255,255,0)')
  glint.addColorStop(0.5, 'rgba(255,255,255,0.22)')
  glint.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.save()
  ctx.beginPath()
  ctx.rect(-LANE_HALF, 0, LANE_HALF * 2, BACK_END)
  ctx.clip()
  ctx.fillStyle = glint
  ctx.fillRect(-LANE_HALF, y - 0.5, LANE_HALF * 2, 1)
  ctx.restore()
}

function markings(ctx: CanvasRenderingContext2D) {
  // Foul line.
  ctx.fillStyle = 'rgba(10,0,25,0.85)'
  ctx.fillRect(-LANE_HALF, -0.012, LANE_HALF * 2, 0.024)

  // Guide dots, then the seven arrows in their chevron.
  ctx.fillStyle = 'rgba(15,0,35,0.5)'
  for (const board of [3, 5, 8, 11, 14, 25, 28, 31, 34, 36]) {
    ctx.beginPath()
    ctx.arc(-LANE_HALF + (board / BOARDS) * LANE_HALF * 2, 0.55, 0.009, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 7; i++) {
    const board = 5 + i * 5
    const x = -LANE_HALF + (board / BOARDS) * LANE_HALF * 2
    const y = 1.15 + (3 - Math.abs(i - 3)) * 0.07
    ctx.beginPath()
    ctx.moveTo(x, y + 0.09)
    ctx.lineTo(x - 0.018, y)
    ctx.lineTo(x + 0.018, y)
    ctx.closePath()
    ctx.fillStyle = 'rgba(15,0,35,0.55)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.lineWidth = 0.004
    ctx.stroke()
  }
}

function deck(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  ctx.fillRect(-LANE_HALF, DECK, LANE_HALF * 2, PIT - DECK)
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 0.004
  ctx.beginPath()
  ctx.moveTo(-LANE_HALF, DECK)
  ctx.lineTo(LANE_HALF, DECK)
  ctx.stroke()
  // Pin spots.
  ctx.fillStyle = 'rgba(20,0,40,0.35)'
  for (const s of RACK) {
    ctx.beginPath()
    ctx.arc(s.x, s.y, PIN_R * 0.45, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** The pit and its curtain: the dark the pins disappear into. */
function pit(ctx: CanvasRenderingContext2D, t: number) {
  const g = ctx.createLinearGradient(0, PIT, 0, PIT + 0.3)
  g.addColorStop(0, '#05010d')
  g.addColorStop(1, '#130828')
  ctx.fillStyle = g
  ctx.fillRect(-GUTTER_OUT, PIT, GUTTER_OUT * 2, 0.3)
  ctx.strokeStyle = hsl(t * 60, 100, 70, 0.8)
  ctx.lineWidth = 0.006
  ctx.beginPath()
  ctx.moveTo(-GUTTER_OUT, PIT + 0.3)
  ctx.lineTo(GUTTER_OUT, PIT + 0.3)
  ctx.stroke()
}

/** Chrome channels either side, with the kickback walls beside the deck. */
function gutters(ctx: CanvasRenderingContext2D, t: number) {
  for (const side of [-1, 1]) {
    const inner = side * LANE_HALF
    const outer = side * GUTTER_OUT
    const g = ctx.createLinearGradient(inner, 0, outer, 0)
    g.addColorStop(0, '#0d0820')
    g.addColorStop(0.5, '#2a1e4a')
    g.addColorStop(1, '#0d0820')
    ctx.fillStyle = g
    ctx.fillRect(Math.min(inner, outer), APPROACH_Y + 0.25, GUTTER_OUT - LANE_HALF, PIT - APPROACH_Y - 0.25)

    // An iridescent sheen sliding down the channel.
    const sheen = ctx.createLinearGradient(0, 0, 0, PIT)
    for (let i = 0; i <= 6; i++) sheen.addColorStop(i / 6, hsl(t * 80 + i * 60 + side * 90, 100, 70, 0.12))
    ctx.fillStyle = sheen
    ctx.fillRect(Math.min(inner, outer), APPROACH_Y + 0.25, GUTTER_OUT - LANE_HALF, PIT - APPROACH_Y - 0.25)

    // Kickbacks.
    ctx.fillStyle = hsl(t * 60 + (side > 0 ? 180 : 0), 100, 65, 0.85)
    ctx.fillRect(outer - (side > 0 ? 0.02 : 0), DECK - 0.1, 0.02, PIT - DECK + 0.1)
  }
}

/**
 * The pity bumpers. `lift` runs 0 to 1 as they rise, so they grow out of the
 * gutter edge rather than blinking on.
 */
function bumpers(ctx: CanvasRenderingContext2D, t: number, lift: number) {
  if (lift <= 0.01) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const side of [-1, 1]) {
    const x = side * (LANE_HALF + 0.005)
    const g = ctx.createLinearGradient(0, 0, 0, DECK)
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, hsl(t * 120 + i * 45, 100, 65, lift))
    for (const [w, a] of [[0.05, 0.15], [0.026, 0.35], [0.012, 1]] as const) {
      ctx.strokeStyle = g
      ctx.globalAlpha = a * lift
      ctx.lineWidth = w * lift
      ctx.beginPath()
      ctx.moveTo(x, APPROACH_Y + 0.2)
      ctx.lineTo(x, DECK)
      ctx.stroke()
    }
  }
  ctx.restore()
}

export function drawLane(ctx: CanvasRenderingContext2D, t: number, bumperLift: number) {
  gutters(ctx, t)
  approach(ctx)
  surface(ctx, t)
  oil(ctx, t)
  markings(ctx)
  deck(ctx)
  pit(ctx, t)
  bumpers(ctx, t, bumperLift)
}
