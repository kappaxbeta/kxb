'use client'

import { Globe, X } from 'lucide-react'
import { useState, useTransition } from 'react'
import { WorldChooser } from '@/app/components/chooser/world-chooser'
import { Add, Section } from '@/app/ovaloffice/studio/parts'
import { primeSet } from '@/app/world/shots/set-cache'
import { worldSet } from '@/domain/scenes/actions'
import type { PickableWorld } from '@/domain/scenes/pickable-world'
import type { BlockSpec } from '@/domain/studio/scene'

/**
 * Somebody else's world, as this scene's set.
 *
 * ---------------------------------------------------------------------------
 * The browsing is somebody else's
 * ---------------------------------------------------------------------------
 * `WorldChooser` is where a world is looked at and picked, here and in a show's
 * bible both. This is the panel around it: what stands in the scene now, and
 * what happens to the document when that changes.
 *
 * ---------------------------------------------------------------------------
 * Choosing a world is not copying one
 * ---------------------------------------------------------------------------
 * It was, and the world arrived as its middle hundred and twenty blocks because
 * the document goes in the URL - see `SetSpec` in `@/domain/studio/scene` for
 * why that stopped being tenable. Now the document names the world and the
 * renderer fetches it, so what lands is the whole place.
 *
 * The blocks still come back to the caller here, because two things want them
 * at the moment of choosing and neither can wait for the render: the camera has
 * to be aimed at where the world actually is, and the cache wants priming so
 * the viewport does not fetch the identical list a second time.
 *
 * ---------------------------------------------------------------------------
 * Why it is one component used by two panels
 * ---------------------------------------------------------------------------
 * Both studios want the same set from the same catalogue; what differs is what
 * each does about its camera - a still has one framing to re-aim, a shot has a
 * list of them somebody authored. So the picker owns the browsing and each
 * panel decides what a chosen world means for its own document.
 */
export type ImportableWorld = PickableWorld

export function WorldPicker({
  worlds,
  current,
  onPick,
  onClear,
}: {
  worlds: ImportableWorld[]
  /** The world standing in the scene now, if any. */
  current: string | null
  /**
   * What to do with the chosen world. Returns a line to show, or nothing.
   *
   * The caller writes the note because only it knows what it did - a still
   * re-frames its camera, a shot may have left a camera move alone - and a
   * message written here would have to guess.
   */
  onPick: (
    worldId: string,
    blocks: BlockSpec[],
    counts: { props: number; dropped: number },
  ) => string | null
  /** Take the world away again, leaving whatever was placed by hand. */
  onClear: () => void
}) {
  const [open, setOpen] = useState(false)
  // Kept, because one found by searching is not in `worlds`.
  const [picked, setPicked] = useState<PickableWorld | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const standing =
    picked?.id === current ? picked : worlds.find((candidate) => candidate.id === current)

  function use(world: PickableWorld) {
    setOpen(false)
    setPicked(world)
    setNote(null)
    start(async () => {
      const result = await worldSet(world.id)
      if (!result.ok) {
        setNote(result.error)
        return
      }
      // Into the cache before the document changes, so the viewport draws the
      // world it was just handed rather than asking for it again.
      primeSet(world.id, {
        blocks: result.blocks,
        name: result.name,
        dropped: result.dropped,
        props: result.props,
      })
      setNote(
        onPick(world.id, result.blocks, { props: result.props, dropped: result.dropped }) ??
          `${result.blocks.length} blocks`,
      )
    })
  }

  return (
    <Section
      title="The set"
      summary={current ? (standing?.name ?? 'a world') : `${worlds.length} to choose from`}
      icon={Globe}
    >
      <Add
        label={pending ? 'Fetching…' : current ? 'Choose another world' : 'Choose a world'}
        icon={Globe}
        disabled={pending}
        onClick={() => setOpen(true)}
      />

      {open && (
        <WorldChooser
          worlds={worlds}
          current={current}
          onPick={use}
          onClose={() => setOpen(false)}
        />
      )}

      {current && (
        <button
          type="button"
          onClick={() => {
            onClear()
            setNote('the set is gone — whatever you placed by hand is still there')
          }}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-line/50 px-2 py-1.5 text-xs text-ink-muted transition hover:border-accent/60 hover:text-ink"
        >
          <X className="size-3.5" aria-hidden />
          Empty the stage
        </button>
      )}

      {note && <p className="text-xs leading-relaxed text-ink-muted">{note}</p>}
    </Section>
  )
}

/** What to say about what did not survive the trip. Shared, so both panels say it the same way. */
export function importNote(kept: number, counts: { props: number; dropped: number }): string {
  if (counts.dropped > 0) {
    // Only reachable by a world above `SET_BLOCK_CAP`, which is thousands of
    // blocks - so this is now a remark about a very large world rather than the
    // apology it used to be for every world.
    return `${kept} blocks, nearest the middle — ${counts.dropped} left behind`
  }
  return `the whole world — ${kept} blocks${counts.props > 0 ? `, ${counts.props} props skipped` : ''}`
}
