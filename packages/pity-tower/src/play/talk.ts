import { GUESTS, GUEST_KINDS, type Cue, type Side } from '../sim'

/** Everything that is said during a night. The pity is meant sincerely, which is the joke. */
export type Said = { kind: 'hour' | 'pity' | 'bad' | 'trick'; text: string; small?: string }

const SORRY = ['SORRY ABOUT THE LIGHTS', 'WE FEEL TERRIBLE', 'THESE ARE FOR YOU', 'IT WAS A NICE LIGHT', 'NO HARD FEELINGS?', 'YOU ARE DOING SO WELL']
const CHEER = ['IT WAS A LOVELY CROWD', 'THEY TRIED THEIR BEST', 'YOUR GUESTS WERE VERY POLITE', 'NEXT TIME, PROBABLY']
const NIGHT = ['The gates are open', '', '', '', 'The sky is going pink', 'One more hour']

export function sayFor(cue: Cue, me: Side | null, turn: number): Said | null {
  if (cue.type === 'hour') {
    const woken = GUEST_KINDS.filter((kind) => cue.hour > 0 && GUESTS[kind].from === cue.hour).map((kind) => `${GUESTS[kind].name}S`)
    return { kind: 'hour', text: cue.hour === 0 ? 'MIDNIGHT' : `${cue.hour} AM`, small: woken.length > 0 ? `${woken.join(' and ')} are awake` : NIGHT[cue.hour] }
  }
  if (cue.type === 'pity') {
    if (me !== null && cue.side !== me) return null
    const lines = cue.side === 0 ? SORRY : CHEER
    return { kind: 'pity', text: lines[turn % lines.length], small: cue.side === 0 ? `+${cue.amount} coins` : `+${cue.amount} hype` }
  }
  if (cue.type === 'rewind') return { kind: 'trick', text: '◀◀ REWIND' }
  if (cue.type === 'glitch') return { kind: 'trick', text: 'NO SIGNAL', small: `${cue.towers} ${cue.towers === 1 ? 'tower is' : 'towers are'} off` }
  return null
}

/** One line of help, for as long as it is news. */
export type Known = { side: Side | null; seconds: number; built: number; sent: number; upgraded: boolean; ready: boolean; tool: boolean; aiming: boolean; chosen: boolean; touch: boolean }
export function hintFor({ side, seconds, built, sent, upgraded, ready, tool, aiming, chosen, touch }: Known): string | null {
  if (side === null) return 'Both chairs are taken. You are watching.'
  if (aiming) return `${touch ? 'Tap' : 'Click'} the towers you want switched off`
  if (side === 0) {
    if (tool) return 'Put it beside the road. Gold tiles see further'
    if (built === 0) return `${touch ? 'Tap' : 'Click'} a tower, then a tile`
    if (built < 3 && seconds < 60) return 'Palms and boomboxes first. Dolphins come at 1 AM'
    if (!upgraded && !chosen && built >= 3 && seconds < 130) return `${touch ? 'Tap' : 'Click'} a tower to make it better`
    if (ready && seconds < 150) return 'REWIND sends everybody back up the road'
    return null
  }
  if (sent === 0) return `${touch ? 'Tap' : 'Click'} somebody to send them. Hold for a crowd`
  if (sent < 8 && seconds < 45) return 'Every guest you send makes hype come faster'
  if (seconds < 75) return 'Pick a gate, save up, and send a crowd at once'
  if (ready && seconds < 150) return 'GLITCH switches off the towers in one spot'
  return null
}
