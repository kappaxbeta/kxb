import { describe, expect, test } from 'bun:test'
import { CART } from '@/app/components/cartridge/model'
import {
  columnCentre,
  columnsFor,
  gapTop,
  placeOnShelf,
  SHELF_MARGIN,
  sharpness,
  sideLimit,
  shelfExtent,
} from '@/app/components/cartridge/grid'

/**
 * The grid, which is the one part of the shelf a test can reach.
 *
 * The rest of it is a WebGL context and a pointer. This is the arithmetic that
 * decides whether the last row is centred, whether two cartridges ever overlap,
 * and whether turning a phone changes how many there are - all of which are
 * wrong in ways a screenshot at one width would not show.
 */

describe('columnsFor', () => {
  test('never draws one per row, however narrow', () => {
    // A single column is a list, and a list is what the shelf replaced.
    expect(columnsFor(200)).toBeGreaterThanOrEqual(2)
    expect(columnsFor(1)).toBeGreaterThanOrEqual(2)
    expect(columnsFor(0)).toBeGreaterThanOrEqual(2)
  })

  test('stops widening, so a cartridge on a big screen stays an object', () => {
    expect(columnsFor(4000)).toBe(columnsFor(10000))
  })

  test('grows with the container and never shrinks', () => {
    let last = 0
    for (let width = 0; width <= 2000; width += 37) {
      const columns = columnsFor(width)
      expect(columns).toBeGreaterThanOrEqual(last)
      last = columns
    }
  })
})

describe('columnsFor, given a size', () => {
  test('a bigger cartridge means fewer of them', () => {
    // The store's whole reason for the knob: the same container, three
    // cartridges instead of six, because the page is arguing rather than
    // listing.
    expect(columnsFor(1200, 330)).toBeLessThan(columnsFor(1200))
  })

  test('the floor and the ceiling still hold', () => {
    expect(columnsFor(200, 330)).toBeGreaterThanOrEqual(2)
    expect(columnsFor(9000, 40)).toBe(columnsFor(9000, 10))
  })
})

describe('placeOnShelf', () => {
  test('centres the grid on the origin', () => {
    const { columns, rows } = shelfExtent(6, 3)
    const spots = Array.from({ length: 6 }, (_, index) => placeOnShelf(index, columns, rows))

    const middleX = spots.reduce((sum, spot) => sum + spot[0], 0) / spots.length
    const middleY = spots.reduce((sum, spot) => sum + spot[1], 0) / spots.length

    expect(Math.abs(middleX)).toBeLessThan(1e-9)
    expect(Math.abs(middleY)).toBeLessThan(1e-9)
  })

  test('reads left to right and top to bottom', () => {
    const first = placeOnShelf(0, 3, 2)
    const second = placeOnShelf(1, 3, 2)
    const fourth = placeOnShelf(3, 3, 2)

    expect(second[0]).toBeGreaterThan(first[0])
    expect(second[1]).toBe(first[1])
    // The next row is *below*, which in a Y-up scene means a smaller number.
    expect(fourth[1]).toBeLessThan(first[1])
  })

  test('leaves a gap between neighbours rather than butting them together', () => {
    const gap = placeOnShelf(1, 3, 1)[0] - placeOnShelf(0, 3, 1)[0]
    expect(gap).toBeGreaterThan(CART.width)
  })

  test('a short last row starts at the left edge rather than centring itself', () => {
    // Seven into three is two full rows and a single. It belongs under the
    // first column, not under the middle one - a centred orphan reads as a
    // caption for the grid above it.
    const { columns, rows } = shelfExtent(7, 3)
    expect(rows).toBe(3)
    expect(placeOnShelf(6, columns, rows)[0]).toBe(placeOnShelf(0, columns, rows)[0])
  })
})

describe('shelfExtent', () => {
  test('leaves room around the outermost cartridge for it to lean into', () => {
    /*
      The clipping guard. The camera is fitted to this rectangle, so a corner
      cartridge that grows as it lifts has to have somewhere to grow into -
      otherwise the first thing anybody sees when they point at one is its
      corner being sliced off by the edge of the canvas.
    */
    for (const [count, columns] of [
      [5, 5],
      [8, 3],
      [1, 2],
    ] as const) {
      const frame = shelfExtent(count, columns)
      const spots = Array.from({ length: count }, (_, index) =>
        placeOnShelf(index, frame.columns, frame.rows),
      )

      const rightmost = Math.max(...spots.map((spot) => spot[0])) + CART.width / 2
      const highest = Math.max(...spots.map((spot) => spot[1])) + CART.height / 2

      expect(frame.width / 2 - rightmost).toBeGreaterThanOrEqual(SHELF_MARGIN)
      expect(frame.height / 2 - highest).toBeGreaterThanOrEqual(SHELF_MARGIN)
    }
  })

  test('always has a row, so an empty shelf is not a zero-height element', () => {
    expect(shelfExtent(0, 3).rows).toBe(1)
    expect(shelfExtent(0, 3).height).toBeGreaterThan(0)
  })

  test('covers every item', () => {
    for (let count = 1; count <= 40; count += 1) {
      const { columns, rows } = shelfExtent(count, 4)
      expect(columns * rows).toBeGreaterThanOrEqual(count)
    }
  })
})

describe('a gap under a row', () => {
  /*
    The panel a cartridge opens sits *in* the shelf, under the row it came
    from. Measured from the top of the frame, which is where the element's own
    top is, the rows above must not move at all - otherwise clicking a
    cartridge would shift the very thing that was just clicked - and every row
    below must drop by exactly the gap, or the panel overlaps it.
  */
  const columns = 3
  const rows = 3
  const height = 1.7
  const fromTop = (index: number, gap: number, after: number | null) => {
    const frame = shelfExtent(9, columns, gap)
    const y = placeOnShelf(index, columns, rows, after === null ? null : { after, height: gap })[1]
    return frame.height / 2 - y
  }

  test('keeps the row it opens under, and every row above, where it was', () => {
    for (const index of [0, 1, 2, 3, 4, 5]) {
      expect(fromTop(index, height, 1)).toBeCloseTo(fromTop(index, 0, null), 9)
    }
  })

  test('drops every row below it by the whole gap', () => {
    for (const index of [6, 7, 8]) {
      expect(fromTop(index, height, 1) - fromTop(index, 0, null)).toBeCloseTo(height, 9)
    }
  })

  test('starts below the row it opens under and above the next one', () => {
    const top = gapTop(1)
    expect(top).toBeGreaterThan(fromTop(3, 0, null))
    expect(top).toBeLessThan(fromTop(6, 0, null))
  })

  test('points at the column the cartridge is in', () => {
    const frame = shelfExtent(9, columns)
    for (let column = 0; column < columns; column += 1) {
      const x = placeOnShelf(column, columns, rows)[0]
      expect(columnCentre(column)).toBeCloseTo(frame.width / 2 + x, 9)
    }
  })
})

/**
 * A buffer over the browser's cap comes back smaller than three thinks it is,
 * and the shelf is then drawn somewhere other than where it is pressed.
 */
describe('sharpness', () => {
  test('is the screen, up to two, for a shelf that fits', () => {
    expect(sharpness(984, 1652, 2)).toBe(2)
    expect(sharpness(984, 1652, 3)).toBe(2)
    expect(sharpness(984, 1652, 1)).toBe(1)
    expect(sharpness(0, 0, 2)).toBe(2)
  })

  test('never asks for more than a browser gives', () => {
    for (const [width, height] of [
      [1100, 7867],
      [812, 9354],
      [984, 40_000],
      [358, 20_000],
    ] as const) {
      const ratio = sharpness(width, height, 2)
      expect(ratio).toBeLessThan(2)
      expect(width * ratio * height * ratio).toBeLessThanOrEqual(5760 * 5760 + 1)
      expect(height * ratio).toBeLessThanOrEqual(16384.001)
    }
  })

  test('stays inside a phone GPU, which gives less than a desk one', () => {
    // Thirty rows of two on a phone at 2x: 14000 pixels asked for, 8192 given.
    for (const side of [8192, 4096]) {
      expect(7000 * sharpness(358, 7000, 2, side)).toBeLessThanOrEqual(side + 0.001)
    }
    // And a shelf that fits is as sharp as it was.
    expect(sharpness(358, 1500, 2, 8192)).toBe(2)
  })

  test('takes the smaller of what the browser and the GPU allow', () => {
    const gpu = (renderbuffer: number, texture: number) => ({
      MAX_RENDERBUFFER_SIZE: 1,
      MAX_TEXTURE_SIZE: 2,
      getParameter: (name: number) => (name === 1 ? renderbuffer : texture),
    })
    expect(sideLimit(gpu(8192, 4096))).toBe(4096)
    expect(sideLimit(gpu(32768, 32768))).toBe(16384)
  })
})
