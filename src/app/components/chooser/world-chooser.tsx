'use client'

import { useEffect, useRef, useState } from 'react'
import { Chooser } from '@/app/components/chooser/chooser'
import { ChooserField } from '@/app/components/chooser/chooser-field'
import { Preview } from '@/app/components/chooser/preview'
import { templateMark } from '@/app/world/lounge/_canvas/template-marks'
import { primeSet } from '@/app/world/shots/set-cache'
import { searchWorlds, worldSet } from '@/domain/scenes/actions'
import { groundOfSet } from '@/domain/scenes/ground-sets'
import { type PickableWorld, WORLD_SHELVES } from '@/domain/scenes/pickable-world'
import type { BlockSpec } from '@/domain/studio/scene'

/** The drawing a ready-made ground has instead of a photograph. */
export function worldMark(id: string) {
  const ground = groundOfSet(id)
  return ground ? <span className="block size-8">{templateMark(ground.id)}</span> : undefined
}

type Seen = { id: string; blocks: BlockSpec[]; problem: string | null }

/**
 * Every world there is, to look round before standing a scene in one.
 *
 * The list came with the page and is not everything: the last shelf is the
 * most-used of what people have published, and typing asks for the rest.
 */
export function WorldChooser({
  worlds,
  current,
  onPick,
  onClose,
}: {
  worlds: readonly PickableWorld[]
  current: string | null
  onPick: (world: PickableWorld) => void
  onClose: () => void
}) {
  const [more, setMore] = useState<PickableWorld[]>([])
  const [looking, setLooking] = useState(current ?? worlds[0]?.id ?? null)
  const [seen, setSeen] = useState<Seen | null>(null)
  const waiting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const known = new Set(worlds.map((world) => world.id))
  const all = [...worlds, ...more.filter((world) => !known.has(world.id))]

  useEffect(() => {
    if (!looking) return
    let live = true
    void worldSet(looking)
      .then((found) => {
        if (!live) return
        // Into the cache the stage draws from, or it would ask a second time.
        if (found.ok) primeSet(looking, found)
        setSeen(
          found.ok
            ? { id: looking, blocks: found.blocks, problem: null }
            : { id: looking, blocks: [], problem: found.error },
        )
      })
      .catch(() => {
        if (live) setSeen({ id: looking, blocks: [], problem: 'That world did not load' })
      })
    return () => {
      live = false
    }
  }, [looking])

  useEffect(() => () => clearTimeout(waiting.current), [])

  function search(term: string) {
    clearTimeout(waiting.current)
    if (term.trim().length < 2) return
    // A beat after the last key, so a name is one question rather than nine.
    waiting.current = setTimeout(() => {
      void searchWorlds(term).then((found) =>
        // Added rather than replaced: an answer that arrives late is still an
        // answer, and what is being looked at must not drop off the list.
        setMore((before) => [
          ...before,
          ...found.filter((world) => !before.some((one) => one.id === world.id)),
        ]),
      )
    }, 300)
  }

  const here = seen?.id === looking ? seen : null

  return (
    <Chooser
      title="Choose a place"
      shelves={WORLD_SHELVES}
      choices={all.map((world) => ({
        id: world.id,
        label: world.name,
        shelf: world.shelf,
        picture: world.poster,
        mark: worldMark(world.id),
        detail:
          world.shelf === 'community'
            ? world.origin === 'platform'
              ? 'by kxb.team'
              : (world.spaceName ?? undefined)
            : undefined,
      }))}
      current={current}
      fit="cover"
      preview={(id) =>
        here && here.id === id && !here.problem ? (
          <Preview subject={{ kind: 'world', worldId: id, blocks: here.blocks }} />
        ) : (
          <p className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">
            {here?.problem ?? 'Building it…'}
          </p>
        )
      }
      blocked={here !== null && here.problem !== null}
      onSearch={search}
      onLook={setLooking}
      onPick={(id) => {
        const world = all.find((one) => one.id === id)
        if (world) onPick(world)
      }}
      onClose={onClose}
    />
  )
}

/** Where a place in the story is. */
export function WorldField({
  name,
  worlds,
  value,
  onChange,
}: {
  name?: string
  worlds: readonly PickableWorld[]
  value: string | null
  onChange: (id: string | null) => void
}) {
  // Kept beside the id, because a world found by searching is not in `worlds`
  // until the page is next read.
  const [picked, setPicked] = useState<PickableWorld | null>(null)
  const world = picked?.id === value ? picked : worlds.find((one) => one.id === value)

  return (
    <ChooserField
      label="Set in"
      name={name}
      value={value}
      picture={world?.poster ?? null}
      mark={value ? worldMark(value) : undefined}
      title={value ? (world?.name ?? 'A world that is gone') : null}
      empty="A patch of grass, until you pick a place"
      onClear={() => onChange(null)}
    >
      {(close) => (
        <WorldChooser
          worlds={worlds}
          current={value}
          onPick={(chosen) => {
            setPicked(chosen)
            onChange(chosen.id)
            close()
          }}
          onClose={close}
        />
      )}
    </ChooserField>
  )
}
