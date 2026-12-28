import { t } from '../german'
import { COLOURS, CRITTERS, TRACKS, type Kind, type Place, type Rocket } from '../village'

/**
 * What two people in one village say to each other. Everything is read with
 * suspicion: anybody holding the invitation can send these.
 *
 * There are no free words in here on purpose. A visitor can say one of a few
 * things, and those are kept as numbers.
 */
export const SAYINGS = ['HELLO!', 'NICE PLACE!', 'COME WITH ME', 'DANCE!', 'HA HA HA', 'BYE BYE'] as const
export const POSES = ['idle', 'walk', 'run', 'air', 'floor', 'chair', 'lie', 'dance'] as const
export type Pose = (typeof POSES)[number]

export interface Here {
  from: string
  name: string
  kind: Kind
  colour: string
  place: Place
  x: number
  y: number
  z: number
  face: number
  pose: Pose
  dance: number
}
export const HERE = 'kd-here'
export const ASK = 'kd-ask'
export const VILLAGE = 'kd-village'
export const SAY = 'kd-say'
export const CLUB = 'kd-club'
export const BOOM = 'kd-boom'

type Loose = Record<string, unknown>
const loose = (raw: unknown): Loose | null => (raw && typeof raw === 'object' ? (raw as Loose) : null)
const sender = (raw: Loose): string | null => (typeof raw.from === 'string' && raw.from.length > 0 && raw.from.length < 80 ? raw.from : null)
const number = (value: unknown, most: number): number | null => (typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= most ? value : null)
const PLACES: readonly Place[] = ['out', 'home', 'club', 'at:dragon', 'at:turtle', 'at:butterfly', 'at:cowgirl']

/** Whoever gave no name is called something in the language of whoever reads it. */
function named(raw: unknown): string {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, 20)
  return name === 'A stranger' ? t('A stranger') : name || t('Somebody')
}
export function readHere(raw: unknown): Here | null {
  const said = loose(raw)
  const from = said && sender(said)
  if (!said || !from) return null
  const kind = (Object.keys(CRITTERS) as Kind[]).find((one) => one === said.kind)
  const place = PLACES.find((one) => one === said.place)
  const pose = POSES.find((one) => one === said.pose)
  const [x, y, z, face] = [number(said.x, 64), number(said.y, 64), number(said.z, 64), number(said.face, 100)]
  if (!kind || !place || !pose || x === null || y === null || z === null || face === null) return null
  return {
    from, name: named(said.name), kind, colour: COLOURS[kind].find((one) => one.id === said.colour)?.id ?? '', place, x, y, z, face, pose, dance: Math.floor(number(said.dance, 2) ?? 0),
  }
}
export function readFrom(raw: unknown): string | null {
  const said = loose(raw)
  return said && sender(said)
}
export function readSay(raw: unknown): { from: string; word: number } | null {
  const said = loose(raw)
  const from = said && sender(said)
  const word = said && number(said.word, SAYINGS.length - 1)
  return from && word !== null && word >= 0 && Number.isInteger(word) ? { from, word } : null
}
export function readClub(raw: unknown): { from: string; on: boolean; track: number } | null {
  const said = loose(raw)
  const from = said && sender(said)
  const track = said && number(said.track, TRACKS.length - 1)
  return said && from && typeof said.on === 'boolean' && track !== null && track >= 0 && Number.isInteger(track) ? { from, on: said.on, track } : null
}
/** A firework, lit now as far as we are concerned: clocks differ, and nobody wants half of one. */
export function readBoom(raw: unknown, now: number): { from: string; rocket: Rocket } | null {
  const said = loose(raw)
  const from = said && sender(said)
  if (!said || !from) return null
  const place = PLACES.find((one) => one === said.place)
  const [x, y, z, seed] = [number(said.x, 64), number(said.y, 64), number(said.z, 64), number(said.seed, 999)]
  if (!place || x === null || y === null || z === null || seed === null) return null
  return { from, rocket: { id: now, place, x, y, z, at: now, seed: Math.floor(Math.abs(seed)) } }
}
export function readParcel(raw: unknown): { from: string; to: string; text: string } | null {
  const said = loose(raw)
  const from = said && sender(said)
  return said && from && typeof said.text === 'string' && said.text.length < 400_000 ? { from, to: String(said.to ?? ''), text: said.text } : null
}
