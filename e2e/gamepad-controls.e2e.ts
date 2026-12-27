import { expect, test } from '@playwright/test'
import { A, B, BACK, fakePad, intoGame, keysSent, plugIn, press, push, X } from './pad'

/** The controls panel: see where a button is, move it, and find it moved the next day. `#remap` */
const BASE = process.env.E2E_BASE ?? 'http://localhost:3000'
const GAME = `${BASE}/browse/xp/pity-king/play`

test('a button can be moved, and stays moved #remap', async ({ page }) => {
  await fakePad(page)
  await page.goto(GAME)
  const tab = page.getByRole('button', { name: 'Controls', exact: true })
  await expect(tab).toBeAttached()
  await plugIn(page)

  // Open it, and find Jump on A.
  await press(page, BACK)
  const panel = page.getByRole('dialog', { name: 'Controls' })
  await expect(panel).toBeVisible()
  const jump = panel.getByRole('button', { name: 'Change the button for: Jump' })
  await expect(jump).toHaveText('A')

  // Everything by pad: down to Jump, A to choose it, X to put it there.
  for (let step = 0; step < 12 && !(await jump.evaluate((one) => one === document.activeElement)); step += 1) await push(page, 0, 1, 120)
  await expect(jump).toBeFocused()
  await press(page, A)
  await expect(panel.getByRole('button', { name: 'Press a button' })).toBeVisible()
  await press(page, X)
  await expect(jump).toHaveText('X')
  await press(page, B)
  await expect(panel).toBeHidden()

  // The next day.
  await page.reload()
  await expect(tab).toBeAttached()
  await plugIn(page)
  await press(page, BACK)
  await expect(jump).toHaveText('X')
  await press(page, B)

  // And it is what the game hears.
  await intoGame(page)
  await keysSent(page)
  await press(page, A, 150)
  expect(await keysSent(page)).not.toContain('Space')
  await press(page, X, 150)
  expect(await keysSent(page)).toContain('Space')
})

test('a joystick is listed by its numbers #remap', async ({ page }) => {
  await fakePad(page, 'joystick')
  await page.goto(GAME)
  await expect(page.getByRole('button', { name: 'Controls', exact: true })).toBeAttached()
  await plugIn(page)
  await push(page, 0, 1)
  await page.getByRole('button', { name: 'Controls', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Change the button for: Jump' })).toHaveText(/1/)
})
