'use client'

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { studioEnvironment } from '@/app/components/cartridge/studio'
import { Cartridge, type ShelfItem, type ShelfPointer } from '@/app/components/cartridge/cartridge'
import {
  columnCentre,
  columnsFor,
  FOV,
  gapTop,
  placeOnShelf,
  sharpness,
  shelfExtent,
  sideLimit,
  standBack,
} from '@/app/components/cartridge/grid'

/**
 * A shelf of cartridges.
 *
 * ---------------------------------------------------------------------------
 * The grid is arithmetic, not a layout engine
 * ---------------------------------------------------------------------------
 * `@react-three/flex` is the obvious reach here and it is the wrong one: it is
 * unmaintained, its last release predates React 18, and it peer-requires React
 * ^18 against this app's 19 - so it arrives as a forced install of a yoga wasm
 * build to lay out a **uniform grid**, which is two multiplications. If the
 * shelf ever needs mixed cartridge sizes or wrapping around a caption this is
 * the paragraph to delete; today it would be a dependency and a wasm payload
 * bought with nothing.
 *
 * ---------------------------------------------------------------------------
 * The canvas is sized in world units first
 * ---------------------------------------------------------------------------
 * The grid's world size decides the element's aspect ratio, and the element's
 * measured width decides its height. That order matters: it means one cartridge
 * is the same size in pixels at every column count, so a shelf reflowing from
 * four columns to two makes the cartridges *bigger* rather than the rows
 * shorter, which is what a shelf does when you turn a phone.
 *
 * Because the camera is placed to make the grid exactly fill the frustum at
 * z = 0, a pointer's NDC position maps to the shelf plane by multiplication -
 * no unprojection, and no camera reference outside the canvas.
 *
 * ---------------------------------------------------------------------------
 * Drawn on demand
 * ---------------------------------------------------------------------------
 * `frameloop="demand"`. Nothing here animates on its own, so a shelf sitting in
 * a tab nobody is pointing at costs zero frames. Every source of movement -
 * the pointer, a cover arriving, a nameplate being painted - asks for a frame,
 * and a cartridge that is still catching up asks for the next one itself. See
 * the note at the end of `Cartridge`'s `useFrame`.
 *
 * ---------------------------------------------------------------------------
 * The drawer opens in the shelf, under the row
 * ---------------------------------------------------------------------------
 * The panel a cartridge opens used to be drawn after the shelf, which on a
 * shelf three rows deep put it two rows away from the thing that was clicked -
 * and on a long store page, below the fold. Now the shelf opens a gap under
 * the row the cartridge is in and draws `children` there, with a notch pointing
 * up at the column.
 *
 * Still one canvas. Splitting the shelf into "rows above" and "rows below"
 * would be two WebGL contexts, and a second one created and destroyed every
 * time somebody clicked a different row. Instead the grid grows by the
 * panel's height in world units and the rows under it move down - the camera
 * is already fitted to whatever height the grid says it is.
 */

/** Space between the bottom of the drawer and the row it pushed down. */
const DRAWER_TRAIL_PX = 20

export function CartridgeShelf({
  items,
  selected = null,
  onOpen,
  columns: fixed,
  ideal,
  /** Read out to a screen reader in place of the canvas. */
  label,
  open = null,
  children,
}: {
  items: readonly ShelfItem[]
  selected?: string | null
  onOpen: (ref: string) => void
  /**
   * How many across, when the caller already knows.
   *
   * `columnsFor` floors at two, because a shelf one cartridge wide is a list.
   * That rule is about *shelves*, and a preview of a single cartridge on its
   * own project's page is not one - so the override exists for that case and
   * nothing else.
   */
  columns?: number
  /**
   * How wide one cartridge should be, in CSS pixels. Defaults to a picker's
   * size; the store passes something bigger. See `columnsFor`.
   */
  ideal?: number
  label: string
  /**
   * Which cartridge the drawer opens under.
   *
   * Not `selected`, because they are not always the same one: the battle
   * wizard marks the level that was *picked* and opens whichever was last
   * *looked at*. One that is not on the shelf - filtered out by a search while
   * its panel was open - gets the drawer under the last row, so the answer
   * somebody was reading does not vanish.
   */
  open?: string | null
  /** The drawer. Drawn only while `open` is set. */
  children?: React.ReactNode
}) {
  const frame = useRef<HTMLDivElement>(null)
  const drawer = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  /** The drawer's measured height, in CSS pixels. */
  const [drawerPx, setDrawerPx] = useState(0)
  /** The longest side this GPU draws. Unknown until there is a context. */
  const [side, setSide] = useState<number | undefined>(undefined)

  useEffect(() => {
    const node = frame.current
    if (!node) return

    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width)
    })
    observer.observe(node)
    setWidth(node.getBoundingClientRect().width)

    return () => observer.disconnect()
  }, [])

  const drawing = open !== null && children != null

  /*
    Measured before paint, so the first frame of an open drawer already has its
    gap - otherwise it would lie over the row below for one frame and then jump.
    Observed after that, because what is in the drawer changes height on its own
    (a "taking a copy ..." line, a note appearing).
  */
  useLayoutEffect(() => {
    const node = drawer.current
    if (!drawing || !node) {
      setDrawerPx(0)
      return
    }

    setDrawerPx(node.getBoundingClientRect().height)
    const observer = new ResizeObserver(([entry]) => {
      setDrawerPx(entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [drawing])

  const columnCount = fixed ?? columnsFor(width, ideal)
  const base = shelfExtent(items.length, columnCount)

  /** CSS pixels per world unit. Width never depends on the gap, so this is stable. */
  const scale = width > 0 ? width / base.width : 0

  const openIndex = drawing ? items.findIndex((item) => item.ref === open) : -1
  const gapRow = !drawing ? null : openIndex === -1 ? base.rows - 1 : Math.floor(openIndex / columnCount)
  const gapColumn = openIndex === -1 ? null : openIndex % columnCount

  // The drawer, plus the breathing room under it before the next row.
  const gapWorld = gapRow !== null && scale > 0 ? (drawerPx + DRAWER_TRAIL_PX) / scale : 0

  const { columns, rows, ...world } = shelfExtent(items.length, columnCount, gapWorld)

  const heightPx = (width * world.height) / world.width
  const distance = standBack(world.height)

  /*
    Shared by every cartridge, written by a DOM handler, read in `useFrame`.

    A ref rather than state, and that is not a micro-optimisation: pointer moves
    arrive at screen rate, and a `setState` per move would re-render every
    cartridge on the shelf sixty times a second to change a number none of them
    render with.
  */
  const pointer = useRef<ShelfPointer>({ x: 0, y: 0, near: false })

  /** Filled in from inside the canvas, which is the only place that has one. */
  const askRef = useRef<(() => void) | null>(null)

  const track = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      // NDC, then straight to shelf units - the frustum is the grid, so the two
      // are the same rectangle at two scales.
      const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const ndcY = -(((event.clientY - rect.top) / rect.height) * 2 - 1)

      pointer.current = {
        x: (ndcX * world.width) / 2,
        y: (ndcY * world.height) / 2,
        near: true,
      }
      askRef.current?.()
    },
    [world.width, world.height],
  )

  const release = useCallback(() => {
    pointer.current = { ...pointer.current, near: false }
    askRef.current?.()
  }, [])

  const grid = useMemo(
    () =>
      items.map((item, index) => ({
        item,
        position: placeOnShelf(
          index,
          columns,
          rows,
          gapRow === null ? null : { after: gapRow, height: gapWorld },
        ),
      })),
    [items, columns, rows, gapRow, gapWorld],
  )

  return (
    <div className="relative">
      <div
        ref={frame}
        onPointerMove={track}
        onPointerLeave={release}
        style={{
          // Set from the grid rather than from a fixed aspect, so adding a row
          // grows the element instead of shrinking every cartridge in it.
          height: width > 0 ? heightPx : undefined,
        }}
        className="w-full touch-pan-y"
      >
        {width > 0 && items.length > 0 && (
          <Canvas
            frameloop="demand"
            // Not `[1, 2]`: a long shelf at 2 is more canvas than a browser
            // gives, and then the picture and the clicks part. See `sharpness`.
            dpr={sharpness(width, heightPx, window.devicePixelRatio, side)}
            onCreated={({ gl }) => setSide(sideLimit(gl.getContext()))}
            gl={{ antialias: true, alpha: true }}
          >
            {/*
              Declared rather than passed to `<Canvas camera={...}>`, because
              the distance is not a constant: the camera stands exactly far
              enough back for `world.height` to fill the frustum, and that
              height changes every time the shelf is filtered - twelve
              cartridges over three rows becoming five over two.

              R3F reads the `camera` prop when it *creates* the camera and
              never again, so the element dutifully resized to the new aspect
              while the camera stayed parked at the old distance: the picker
              drew its cartridges at two-thirds size, adrift in a frame far too
              wide for them, the moment you switched tabs. This one follows its
              props.
            */}
            <PerspectiveCamera
              makeDefault
              fov={FOV}
              near={0.1}
              // Past the shelf however far back that is. A fixed 100 was nearer
              // than the cartridges once a phone's shelf passed 28 rows: a blank
              // page that still opened a game wherever it was pressed.
              far={distance + 10}
              position={[0, 0, distance]}
            />
            <Invalidator intoRef={askRef} />
            <Refit height={world.height} />

            {/*
              A room to reflect, then key, fill and a cool rim.

              The lights alone were enough while every cartridge was matte
              plastic and are not enough now: a metal shell with nothing to
              reflect is black, and a clear one with nothing behind it is grey.
              Both need an environment. It is generated rather than fetched -
              no HDR, and in particular no request to `drei`'s presets, which
              are hosted off our origin - and it is a dark room with three neon
              lights in it rather than a white studio, because that is what
              these cartridges are actually standing in.
            */}
            <Studio />

            {/* Far lower than they were before the room arrived. The
                environment is now doing the fill, and the old numbers on top of
                it blew every pale finish out to white. */}
            <ambientLight intensity={0.18} />
            <directionalLight position={[3, 4, 6]} intensity={1.5} />
            <directionalLight position={[-4, -2, 3]} intensity={0.4} color="#8ab4ff" />

            <Suspense fallback={null}>
              {grid.map(({ item, position }) => (
                <Cartridge
                  key={item.ref}
                  item={item}
                  position={position}
                  pointer={pointer}
                  selected={selected === item.ref}
                  onOpen={onOpen}
                />
              ))}
            </Suspense>
          </Canvas>
        )}
      </div>

      {gapRow !== null && (
        <div
          ref={drawer}
          className="absolute inset-x-0"
          style={
            {
              top: gapTop(gapRow) * scale,
              // Where the notch points, as a share of the width. The drawer's
              // own stylesheet reads it; without one the notch is not drawn.
              ...(gapColumn === null
                ? {}
                : { '--drawer-x': `${(columnCentre(gapColumn) / base.width) * 100}%` }),
            } as React.CSSProperties
          }
        >
          {children}
        </div>
      )}

      {/*
        The shelf, for anybody not using a pointer.

        A canvas is one element with no children as far as assistive technology
        is concerned, so the same list exists here as real buttons. Not a
        fallback for a failed render - it is always in the document, and it is
        the reason the visual shelf is allowed to be a canvas at all.
      */}
      <ul className="sr-only">
        <li>{label}</li>
        {items.map((item) => (
          <li key={item.ref}>
            <button type="button" onClick={() => onOpen(item.ref)}>
              {item.name}
            </button>
            {/* Outside the button, so the accessible name of the control stays
                the level's name rather than a paragraph. See `description`. */}
            {item.description && <p>{item.description}</p>}
            {item.joystick && <p>{item.joystick}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Something for the shiny finishes to be shiny *of*.
 *
 * Built once per canvas and attached declaratively - assigning `scene.environment`
 * from an effect would be writing to a value a hook returned, which the
 * immutability rule forbids and which R3F's `attach` does properly. What is
 * actually in the room, and why it is not three's own, is in `studio.ts`.
 */
function Studio() {
  const gl = useThree((state) => state.gl)

  const environment = useMemo(() => studioEnvironment(gl), [gl])

  useEffect(() => () => environment.dispose(), [environment])

  return <primitive object={environment} attach="environment" />
}

/**
 * Hands the canvas's `invalidate` out to the DOM handlers around it.
 *
 * A demand-driven canvas only redraws when something asks, and the thing that
 * knows the pointer moved is a React event on a div outside the reconciler.
 */
/**
 * Asks for a frame whenever the camera has moved.
 *
 * `frameloop="demand"` means nothing redraws itself, and the declarative
 * camera above changes its own position without telling the loop - so the
 * shelf would sit on the last frame it drew, at the old distance, until a
 * pointer moved over it.
 */
function Refit({ height }: { height: number }) {
  const invalidate = useThree((state) => state.invalidate)

  useEffect(() => {
    invalidate()
  }, [height, invalidate])

  return null
}

function Invalidator({ intoRef }: { intoRef: React.RefObject<(() => void) | null> }) {
  const invalidate = useThree((state) => state.invalidate)

  useEffect(() => {
    intoRef.current = invalidate
    return () => {
      intoRef.current = null
    }
  }, [intoRef, invalidate])

  return null
}
