import * as THREE from 'three'
import { makeFigure, type Figure } from './figure'
import { tintOf } from './palette'
import type { Piece } from './stage'

/** Everybody on the island but you, made as they arrive and put away as they leave. */
export function makeFighters(): Piece {
  const object = new THREE.Group()
  const figures = new Map<string, Figure>()
  return {
    object,
    update(stage, dt) {
      const { match, me, playing } = stage.session
      const fired = new Set<string>()
      const stung = new Set<string>()
      for (const cue of stage.cues) {
        if (cue.type === 'shot' || cue.type === 'lob') fired.add(cue.by)
        else if (cue.type === 'hurt') stung.add(cue.to)
      }
      for (const fighter of match.fighters.values()) {
        if (playing && fighter.id === me.id) continue
        let figure = figures.get(fighter.id)
        if (!figure) {
          figure = makeFigure(tintOf(fighter.id, false))
          figures.set(fighter.id, figure)
          object.add(figure.object)
        }
        figure.update(fighter, match.now, dt, fired.has(fighter.id), stung.has(fighter.id))
      }
      for (const [id, figure] of figures) {
        if (match.fighters.has(id)) continue
        object.remove(figure.object)
        figure.dispose()
        figures.delete(id)
      }
    },
    dispose: () => {
      for (const figure of figures.values()) figure.dispose()
      figures.clear()
      object.clear()
    },
  }
}
