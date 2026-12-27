/**
 * The phone's page kit, bundled into `public/xp/phone/kit.js`.
 *
 * The kxb app draws a world in a page of its own (kxbxo `src/sketch`), written
 * as plain script because it is assembled from strings. The pen, its spells and
 * the machines inside things are a few thousand lines of tested TypeScript here,
 * so that page loads *this* code rather than keeping a second copy of it. See
 * `src/app/world/_phone`.
 *
 * Ignored by git and written by `bun run build`, so it can never be older than
 * the source it was made from. `three` stays outside: the page has its own, off
 * `public/xp/vendor/three`, through an import map.
 *
 * The model catalogue is left out - half a megabyte whose only use in here is
 * checking blueprints as they are written. The kit runs ones that were checked,
 * with every model already resolved to a file by the server.
 */
import { stat } from 'node:fs/promises'
import type { BunPlugin } from 'bun'

const OUT = 'public/xp/phone'

const withoutCatalogue: BunPlugin = {
  name: 'without-catalogue',
  setup(build) {
    build.onResolve({ filter: /^@\/domain\/thingiverse\/models$/ }, () => ({
      path: 'models',
      namespace: 'stub',
    }))
    build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      contents: 'export const knownModel = () => true',
      loader: 'ts',
    }))
  },
}

const result = await Bun.build({
  entrypoints: ['src/app/world/_phone/kit.ts'],
  outdir: OUT,
  target: 'browser',
  format: 'esm',
  minify: true,
  external: ['three'],
  plugins: [withoutCatalogue],
})
if (!result.success) {
  for (const log of result.logs) console.error(log)
  process.exit(1)
}

const { size } = await stat(`${OUT}/kit.js`)
console.log(`  ${OUT}/kit.js  ${Math.round(size / 1024)} KB`)
