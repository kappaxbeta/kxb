import type { StudioSceneSummary } from '@kxb/api'
import type { SceneSummary } from '@/domain/scenes/queries'

/**
 * A scene row, as the phone is told about it.
 *
 * Field by field, and not `...scene`: `tenantId`, `authorId` and `forkedFrom`
 * are provenance for the web's own studio to reason about, and the phone has no
 * business with them. Five routes answer with a summary, and five hand-written
 * copies of this list is how one of them starts leaking `authorId`.
 */
export function sceneSummary(scene: SceneSummary): StudioSceneSummary {
  return {
    id: scene.id,
    name: scene.name,
    blurb: scene.blurb,
    seconds: scene.seconds,
    castSize: scene.castSize,
    visibility: scene.visibility,
    origin: scene.origin,
    createdAt: scene.createdAt,
    updatedAt: scene.updatedAt,
  }
}
