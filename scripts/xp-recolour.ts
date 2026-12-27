#!/usr/bin/env bun
/**
 * Bakes an alternate texture into a copy of a `.glb`, so a colourway is a model.
 *
 *     bun run xp:recolour public/xp/packs/spacenina/CombatMech.glb \
 *       ~/Downloads/…/textures/combatmech_texture_alt.png \
 *       public/xp/packs/spacenina/CombatMech_Olive.glb
 *
 * ---------------------------------------------------------------------------
 * Why a colourway has to be a second file
 * ---------------------------------------------------------------------------
 * Several of the character kits ship two textures for one mesh - the mech comes
 * white-and-green and olive-and-orange, same UVs, same rig, same everything
 * else - and the obvious implementation is to load one model and swap
 * `material.map` at draw time. It is the wrong one here, and the reason is not
 * about rendering at all:
 *
 * **A look is one string.** `spacenina/CombatMech` is what a profile stores,
 * what the presence channel carries, what an XP document names and what a
 * `skin_ownership` row points at. A colour that lives only in the renderer is a
 * colour that cannot travel down any of those - so the moment somebody else has
 * to see which one you picked, the swap needs a second field on every one of
 * them, or the id has to carry it. The id carrying it is the smaller change,
 * and it is already how the platformer kit says `barrier_1x1x1_blue`.
 *
 * So a colourway is a model id, a model id is a file, and this is the file.
 *
 * ---------------------------------------------------------------------------
 * Rebuilding the binary chunk rather than patching it
 * ---------------------------------------------------------------------------
 * The two PNGs are not the same length, so the image cannot be swapped in
 * place: every bufferView after it would be pointing a few kilobytes off, and
 * the failure that produces is a mesh of garbage triangles rather than an
 * error. Appending the new image at the end and leaving the old bytes in the
 * file would avoid the arithmetic and ship 80KB nobody draws.
 *
 * So the chunk is rebuilt: every bufferView is copied out, in offset order,
 * with the named image's bytes substituted, and the offsets are recomputed as
 * they are written. Four-byte alignment is kept throughout because glTF
 * accessors require it - a vertex buffer starting at an odd byte is the other
 * way to get garbage triangles.
 *
 * Nothing else is touched. Same nodes, same skin, same joints, same material
 * with the same UVs pointing at the same texture slot - which is what makes the
 * copy play every clip the original does.
 */

import { readFileSync } from 'node:fs'
import { readGlb, recolour, writeGlb } from './glb-paint'

const [source, texture, out] = process.argv.slice(2)
if (!source || !texture || !out) {
  console.error('usage: bun run xp:recolour <source.glb> <texture.png> <out.glb>')
  process.exit(1)
}

const before = readGlb(source)
const after = recolour(before, new Uint8Array(readFileSync(texture)))
writeGlb(out, after)
console.log(`  ${out}  (${(after.bin.byteLength / 1024) | 0}KB of buffer)`)
