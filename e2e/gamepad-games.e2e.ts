import { expect, test } from '@playwright/test'
import { A, BACK, fakePad, intoGame, keysSent, plugIn, press, type PadKind } from './pad'

/** From the cover to playing, and into the list of controls, with nothing but a pad. `#plays` */
const BASE = process.env.E2E_BASE ?? 'http://localhost:3000'
/** One of each kind there is: keys, a stick with halfway, a cursor, two sticks, cards, a level, a sketch. */
const COVERS = ['pity-king', 'pity-asteroid', 'pity-tower', 'pity-shooter', 'pity-racer', 'kappa-digital']
/** These begin at once, with nothing to press first. */
const LEVELS = ['shooter', 'cube-yard']

for (const kind of ['gamepad', 'joystick'] satisfies PadKind[]) {
  for (const id of [...COVERS, ...LEVELS]) {
    test(`${id} starts with a ${kind} #plays`, async ({ page }) => {
      const broken: string[] = []
      page.on('pageerror', (error) => broken.push(error.message))
      await fakePad(page, kind)
      await page.goto(`${BASE}/browse/xp/${id}/play`)
      await expect(page.getByRole('button', { name: 'Controls', exact: true }).last()).toBeAttached()
      await plugIn(page)
      if (LEVELS.includes(id)) {
        await expect(async () => {
          await press(page, A, 150)
          expect(await keysSent(page)).toContain('Space')
        }).toPass({ timeout: 40_000 })
      } else await intoGame(page)
      expect(new URL(page.url()).pathname).toBe(`/browse/xp/${id}/play`)
      await press(page, BACK)
      await expect(page.locator('dialog.pad-panel')).toBeVisible()
      expect(broken).toEqual([])
    })
  }
}

test('what the platform has set is where a button starts #plays', async ({ page }) => {
  await fakePad(page)
  await page.route('**/api/gamepad', (route) => route.fulfill({ json: { general: { b: 'y' }, games: { 'pity-king': { Space: 'x' } } } }))
  await page.goto(`${BASE}/browse/xp/pity-king/play`)
  await expect(page.getByRole('button', { name: 'Controls', exact: true })).toBeAttached()
  await plugIn(page)
  await press(page, BACK)
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Change the button for: Jump' })).toHaveText('X')
})
