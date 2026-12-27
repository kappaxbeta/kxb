import type { Key } from '@/domain/studio/keys'
import type { SetSpec, StudioScene, Vec3 } from '@/domain/studio/scene'
import type { ShotSpec } from '@/domain/studio/shot'

/**
 * How high the floor of a scene is, in blocks.
 *
 * The default grass has its surface at zero. A world is blocks in cells, and
 * its floor is the cell at zero: the surface is one up. So whatever was standing
 * on the one has to be lifted to stand on the other, or it plays the scene sunk
 * into the floor.
 *
 * Applied where a set is *chosen*, never where one is drawn: a saved scene holds
 * heights somebody has already looked at.
 */
export function floorOf(set: SetSpec | null): number {
  return set ? 1 : 0
}

const round = (value: number) => Math.round(value * 1000) / 1000

/** A whole performance, that much higher: the cast, the props, and the lens. */
export function raised(shot: ShotSpec, by: number): ShotSpec {
  if (by === 0) return shot

  const up = ([x, y, z]: Vec3): Vec3 => [x, round(y + by), z]
  // Keys beat the plain value, so a keyed height has to move with it.
  const keyed = (tracks: Record<string, Key[]>, name: string): Record<string, Key[]> =>
    tracks[name]
      ? { ...tracks, [name]: tracks[name].map((key) => ({ ...key, value: round(key.value + by) })) }
      : tracks

  return {
    ...shot,
    cast: shot.cast.map((one) => ({ ...one, y: one.y + by, tracks: keyed(one.tracks, 'y') })),
    balls: shot.balls.map((one) => ({ ...one, y: one.y + by, tracks: keyed(one.tracks, 'y') })),
    blocks: shot.blocks.map((one) => ({
      ...one,
      top: one.top + by,
      tracks: keyed(one.tracks, 'top'),
    })),
    camera: shot.camera.map((key) => ({
      ...key,
      position: up(key.position),
      target: up(key.target),
    })),
  }
}

/** What stands in a still, that much higher. Its camera is framed afresh. */
export function raisedStill(
  scene: StudioScene,
  by: number,
): Pick<StudioScene, 'peeps' | 'balls' | 'blocks'> {
  return {
    peeps: scene.peeps.map((one) => ({ ...one, y: one.y + by })),
    balls: scene.balls.map((one) => ({ ...one, y: one.y + by })),
    blocks: scene.blocks.map((one) => ({ ...one, top: one.top + by })),
  }
}
