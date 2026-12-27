import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Frame callbacks run in the order their components mounted, and nothing else
 * about the code says so. A player's body mounted above its controller is drawn
 * one frame behind the camera following it, which is a jiggle no type, lint rule
 * or screenshot will ever point at - and it was there in all four scenes.
 *
 * So the order in the source is checked, crudely, by reading the source.
 */
const APP = join(import.meta.dir, '..', '..')

const SCENES = [
  { file: 'world/lounge/lounge-scene.tsx', controls: 'PlayerControls', bodies: ['SelfAvatar', 'DrivenVehicle'] },
  { file: 'world/cafe/cafe-scene.tsx', controls: 'Controls', bodies: ['Chef'] },
  { file: 'world/home/home-scene.tsx', controls: 'Controls', bodies: ['Resident'] },
  { file: 'xp/_runtime/simulation.tsx', controls: 'Player', bodies: ['SkinnedBody', 'OwnRing', 'ViewModel'] },
]

/** Where an element is drawn. A mention in prose is `<Name>`, never `<Name` and a gap. */
function drawnAt(source: string, name: string): number {
  return source.search(new RegExp(`<${name}\\s`))
}

describe('the body is drawn after the controller that moves it', () => {
  for (const { file, controls, bodies } of SCENES) {
    const source = readFileSync(join(APP, file), 'utf8')

    for (const body of bodies) {
      it(`${file}: <${body}> is below <${controls}>`, () => {
        expect(drawnAt(source, controls)).toBeGreaterThan(-1)
        expect(drawnAt(source, body)).toBeGreaterThan(drawnAt(source, controls))
      })
    }
  }
})
