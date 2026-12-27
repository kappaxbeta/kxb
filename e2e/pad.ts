import { expect, type Page } from '@playwright/test'

/**
 * A gamepad nobody is holding.
 *
 * A headless browser has none, and there is no way to plug one in. So the page
 * is given one before it loads, at the one door everybody reads them through,
 * and its buttons are pressed from here.
 */
export type PadKind = 'gamepad' | 'joystick'
export const A = 0
export const B = 1
export const X = 2
export const BACK = 8

interface Faked {
  __pad: { axes: number[]; buttons: { pressed: boolean; touched: boolean; value: number }[] }
  __plugged: boolean
  __keys: Set<string>
}

export async function fakePad(page: Page, kind: PadKind = 'gamepad'): Promise<void> {
  await page.addInitScript((stick) => {
    const fake = window as unknown as Faked
    fake.__pad = {
      id: stick ? 'Arcade Stick (Vendor: 1234 Product: 5678)' : 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)',
      index: 0,
      connected: true,
      // What a browser says of anything it does not know: no layout, and two axes.
      mapping: stick ? '' : 'standard',
      timestamp: 0,
      axes: stick ? [0, 0] : [0, 0, 0, 0],
      buttons: Array.from({ length: stick ? 10 : 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    } as Faked['__pad']
    fake.__plugged = false
    fake.__keys = new Set()
    navigator.getGamepads = () => (fake.__plugged ? [fake.__pad as unknown as Gamepad] : [])
    window.addEventListener('keydown', (event) => !event.isTrusted && fake.__keys.add(event.code), true)
  }, kind === 'joystick')
}

export async function plugIn(page: Page): Promise<void> {
  await page.evaluate(() => {
    ;(window as unknown as Faked).__plugged = true
    window.dispatchEvent(new Event('gamepadconnected'))
  })
}

/** Pushes the first stick for a moment. */
export async function push(page: Page, x: number, y: number, ms = 300): Promise<void> {
  const set = (way: number[]) => page.evaluate((way) => (window as unknown as Faked).__pad.axes.splice(0, 2, ...way), way)
  await set([x, y])
  await page.waitForTimeout(ms)
  await set([0, 0])
  await page.waitForTimeout(60)
}

export async function press(page: Page, button: number, ms = 90): Promise<void> {
  const set = (on: boolean) =>
    page.evaluate(([at, on]) => void ((window as unknown as Faked).__pad.buttons[at as number] = { pressed: !!on, touched: !!on, value: on ? 1 : 0 }), [button, on] as const)
  await set(true)
  await page.waitForTimeout(ms)
  await set(false)
  await page.waitForTimeout(60)
}

/** The keys the pad has pressed since this was last asked. */
export const keysSent = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const { __keys } = window as unknown as Faked
    const sent = [...__keys]
    __keys.clear()
    return sent
  })

/** Hands are on the game: there is no ring round any button. Also so before there is anything to put one round. */
export const handsOn = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const ringed = [...document.querySelectorAll<HTMLElement>('button, a, input, select, summary, [role]')].some((one) => one.style.outline.includes('rgb(255, 230, 109)'))
    return !ringed
  })

/** From the cover into the game, answering whatever is asked on the way - the cookies first - with one button. */
export async function intoGame(page: Page): Promise<void> {
  // A joystick's axis counts once it has been seen at rest.
  await page.waitForTimeout(300)
  await expect(async () => {
    if (await handsOn(page)) await push(page, 0, 1, 80)
    expect(await handsOn(page)).toBe(false)
  }).toPass({ timeout: 20_000 })
  await expect(async () => {
    await press(page, A)
    await page.waitForTimeout(700)
    expect(await handsOn(page)).toBe(true)
  }).toPass({ timeout: 40_000 })
}
