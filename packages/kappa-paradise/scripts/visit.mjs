/**
 * A whole first visit and a coming back, played in a real browser.
 *
 *     next build && next start -p 3447        # in the checkout under test
 *     node packages/kappa-paradise/scripts/visit.mjs http://localhost:3447/experiment/kappa-paradise [width height] [folder for pictures]
 *
 * It moves in as a mint turtle, goes into the house and out again, plants a
 * tulip, puts a lantern down and picks it up, sits, lies down and dances, buys
 * a stool and sells a daisy at the stall, sits on the bench by the well,
 * reloads the page and looks for all of it still being there. It fails on any
 * step that does not come out as written and on any error in the console.
 *
 * ---------------------------------------------------------------------------
 * It steers, it does not count
 * ---------------------------------------------------------------------------
 * The first version held a key for so many milliseconds and assumed where that
 * left it. On a quiet machine it passed; with another build running beside it
 * the frames got long, the turtle walked short, and it stood two tiles from
 * the stall pressing a button that was not there. So now it reads where the
 * turtle is (`data-at` on the stage, which the desk writes for exactly this)
 * and walks until it is somewhere, and every check waits for what it expects
 * rather than looking once.
 *
 * The land is different on every visit, but the paths, the square, the stall
 * and the three doors are not, and it keeps to those. It needs the built site
 * rather than the dev server, system Chrome, and the Mac's own GPU: software
 * WebGL draws a village at five frames a second.
 */
import { chromium } from 'playwright-core'

const [url, wide = '1280', tall = '720', out = ''] = process.argv.slice(2)
if (!url) {
  console.error('usage: node visit.mjs <url of /experiment/kappa-paradise> [width height] [folder for pictures]')
  process.exit(2)
}

const place = "document.querySelector('[data-place]')?.dataset.place"
const pose = "document.querySelector('[data-pose]')?.dataset.pose"
const offer = "document.querySelector('button[class*=main]')?.textContent ?? ''"
const shells = "Number(document.querySelector('[class*=chips]')?.lastElementChild.textContent)"
const pockets = "[...document.querySelectorAll('[class*=slots] button')].map((one) => one.getAttribute('aria-label')).filter((one) => one !== 'Empty pocket')"
const hasLantern = "[...document.querySelectorAll('[class*=slots] button')].some((one) => one.getAttribute('aria-label').startsWith('Lantern'))"

const STEPS = [
  { see: 'Paradise' },
  { click: 'Kappa', role: 'radio' }, { click: 'Butterfly', role: 'radio' }, { click: 'Turtle', role: 'radio' }, { click: 'Mint', role: 'radio' },
  { wait: 900 }, { shot: '1-cover' },
  { click: 'Move in' },
  { see: 'Day 1' },
  { eval: place, say: 'starts outside', want: 'village' },
  { click: 'Menu' },
  { eval: "document.querySelector('[class*=sheet]')?.textContent.match(/(Kappa) and (Flutter) live next door\\. (Shelby) keeps the stall/)?.slice(1)", say: "a turtle's neighbours are the dragon and the butterfly, and a turtle keeps the stall", want: ['Kappa', 'Flutter', 'Shelby'] },
  { click: 'Menu' },
  { shot: '2-village' },
  // Up the path and through the door; up the room a little and back down onto the mat.
  { hold: 'KeyW', until: `${place} === 'home'`, say: 'walking into the door is being inside' },
  { walk: [4, 3.5] }, { shot: '3-home' },
  { hold: 'KeyS', until: `${place} === 'village'`, say: 'walking onto the mat is being outside' },
  // A tulip in the grass beside the path, whichever side has room.
  { walk: [7.5, 12.5] },
  { press: 'Digit1' }, { see: 'Red tulip in hand' },
  { seek: 'Plant', moves: ['KeyD', 'KeyA'] },
  { press: 'KeyE' }, { eval: offer, say: 'the big button now offers to dig it up', starts: 'Dig up' },
  { eval: "document.querySelector('[aria-label^=\"Red tulip\"]').getAttribute('aria-label')", say: 'one tulip went into the ground', want: 'Red tulip, 2' },
  // A lantern on the path behind, where nothing can be growing and it is not in the way south.
  { walk: [7.5, 14.4] },
  { press: 'Digit4' }, { see: 'Lantern in hand' },
  { face: 'KeyW' }, { seek: 'Put down', moves: [] },
  { press: 'KeyE' }, { eval: offer, say: 'put down, and the button offers to pick it up', starts: 'Pick up' },
  { eval: hasLantern, say: 'the lantern left the pocket', want: false },
  { wait: 500 }, { shot: '4-planted-and-put-down' },
  { press: 'KeyE' }, { eval: hasLantern, say: 'and came back when it was picked up', want: true },
  { press: 'Digit4' }, { press: 'KeyE' }, { eval: hasLantern, say: 'and is put down again', want: false },
  { press: 'KeyZ' }, { eval: pose, say: 'sits', want: 'sit' }, { eval: offer, say: 'and is offered getting up', starts: 'Get up' },
  { press: 'KeyX' }, { eval: pose, say: 'lies down', want: 'lie' }, { wait: 900 }, { shot: '5-lying' },
  { press: 'KeyC' }, { eval: pose, say: 'dances', want: 'dance' }, { eval: offer, say: 'and is offered stopping', starts: 'Stop' }, { wait: 1100 }, { shot: '6-dancing' },
  { press: 'KeyE' }, { eval: pose, say: 'stops', want: 'up' },
  // Down to the road, along it to the square, and up to the counter.
  { walk: [7.5, 15.6] }, { walk: [16, 15.6] }, { walk: [16, 14.7] },
  { face: 'KeyW' }, { seek: 'Shop', moves: ['KeyW'] },
  { press: 'KeyE' },
  { click: 'Things', role: 'tab' }, { click: 'Buy Stool for 40 shells' },
  { click: 'Sell', role: 'tab' }, { click: 'Sell one Daisy for 5 shells' }, { shot: '7-stall' },
  { press: 'Escape' },
  { eval: shells, say: '300 shells, less a stool, plus a daisy', want: 265 },
  // Along to the bench and up to it.
  { walk: [19.5, 14.7] },
  { face: 'KeyW' }, { seek: 'Sit', moves: ['KeyW', 'KeyW', 'KeyW'] },
  { press: 'KeyE' },
  { eval: pose, say: 'sits on the bench by the well', want: 'sit' }, { wait: 900 }, { shot: '8-on-the-bench' },
  // Long enough for it to have saved itself, then away and back.
  { wait: 3200 },
  { reload: true },
  { see: 'Back to your village' }, { see: '265 shells' }, { shot: '9-cover-on-return' },
  { click: 'Back to your village' },
  { eval: shells, say: 'the shells came back', want: 265 },
  { eval: pockets, say: 'the pockets came back', want: ['Red tulip, 2', 'Daisy, 2', 'Apple sapling, 1', 'Stool, 1'] },
  { eval: `${pose} + ' in the ' + ${place}`, say: 'found standing by the bench, where they were left', want: 'up in the village' },
  { wait: 600 }, { shot: '10-back' },
]

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const context = await browser.newContext({ viewport: { width: Number(wide), height: Number(tall) }, deviceScaleFactor: 1 })
// A throwaway profile that has already read the site's cookie notice, so it is not lying over the buttons.
await context.addInitScript(() => {
  try {
    localStorage.setItem('cookie-consent', 'true')
  } catch {}
})
const page = await context.newPage()
page.setDefaultNavigationTimeout(180_000)
const problems = []
page.on('console', (message) => message.type() === 'error' && !/favicon/.test(message.location().url ?? '') && problems.push(`console: ${message.text()} ${message.location().url ?? ''}`))
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
page.on('response', (response) => response.status() >= 400 && !/favicon/.test(response.url()) && problems.push(`${response.status()}: ${response.url()}`))

const PATIENCE = 20_000
const ready = () => page.waitForFunction(() => !!document.querySelector('[data-ready]'), null, { timeout: 180_000 })
const at = async () => (await page.getAttribute('[data-stage]', 'data-at'))?.split(',').map(Number) ?? null
const tap = async (key, ms = 40) => {
  await page.keyboard.down(key)
  await page.waitForTimeout(ms)
  await page.keyboard.up(key)
}
/** Waits for an expression in the page to come out as wanted, and says what it was if it never does. */
async function comes(expression, test, patience = PATIENCE) {
  const until = Date.now() + patience
  let got
  do {
    got = await page.evaluate(expression).catch(() => undefined)
    if (test(got)) return { ok: true, got }
    await page.waitForTimeout(100)
  } while (Date.now() < until)
  return { ok: false, got }
}
/** Walks to a place by looking where it is: the far axis first, in short pushes once it is close. */
async function walkTo([x, z], near = 0.3) {
  const until = Date.now() + 60_000
  let held = null
  const drop = async () => {
    if (held) await page.keyboard.up(held)
    held = null
  }
  try {
    while (Date.now() < until) {
      const here = await at()
      if (!here) {
        await page.waitForTimeout(100)
        continue
      }
      const [dx, dz] = [x - here[0], z - here[1]]
      if (Math.abs(dx) <= near && Math.abs(dz) <= near) return true
      const alongX = Math.abs(dx) > near && (Math.abs(dx) >= Math.abs(dz) || Math.abs(dz) <= near)
      const key = alongX ? (dx > 0 ? 'KeyD' : 'KeyA') : dz > 0 ? 'KeyS' : 'KeyW'
      if (Math.abs(alongX ? dx : dz) < 1.2) {
        await drop()
        await tap(key, 50)
        await page.waitForTimeout(60)
      } else {
        if (held !== key) {
          await drop()
          await page.keyboard.down((held = key))
        }
        await page.waitForTimeout(30)
      }
    }
    return false
  } finally {
    await drop()
  }
}

let failed = 0
const pass = (line) => console.log(`  ✓ ${line}`)
const fail = (line) => {
  failed += 1
  console.log(`  ✗ ${line}`)
}

await page.goto(url)
await ready()
for (const step of STEPS) {
  try {
    if (step.hold) {
      await page.keyboard.down(step.hold)
      const { ok } = await comes(step.until, (got) => got === true)
      await page.keyboard.up(step.hold)
      if (ok) pass(step.say)
      else fail(step.say)
    } else if (step.walk) {
      if (!(await walkTo(step.walk))) fail(`never got to ${step.walk.join(', ')} (is at ${await at()})`)
    } else if (step.face) {
      // A touch on the stick: enough to turn that way, and at most a third of a tile of walking.
      await tap(step.face)
      await page.waitForTimeout(150)
    } else if (step.press) {
      await page.keyboard.press(step.press)
      await page.waitForTimeout(150)
    } else if (step.click) {
      await page.getByRole(step.role ?? 'button', { name: step.click }).first().click({ timeout: PATIENCE })
      await page.waitForTimeout(150)
    } else if (step.wait) await page.waitForTimeout(step.wait)
    else if (step.reload) {
      await page.reload()
      await ready()
    } else if (step.shot) {
      if (out) await page.screenshot({ path: `${out}/${step.shot}.png` })
    } else if (step.seek) {
      // Turns, and shuffles a little, until the big button offers what is wanted.
      let found = (await comes(offer, (got) => got?.startsWith(step.seek), step.moves.length ? 1500 : PATIENCE)).ok
      for (const key of found ? [] : step.moves) {
        await tap(key)
        found = (await comes(offer, (got) => got?.startsWith(step.seek))).ok || found
        if (found) break
      }
      if (found) pass(`offered "${step.seek}"`)
      else fail(`never offered "${step.seek}" (offers "${await page.evaluate(offer)}", at ${await at()})`)
    } else if (step.eval) {
      const want = JSON.stringify(step.want)
      const { ok, got } = await comes(step.eval, (got) => ('starts' in step ? typeof got === 'string' && got.startsWith(step.starts) : JSON.stringify(got) === want))
      if (ok) pass(step.say)
      else fail(`${step.say}: wanted ${'starts' in step ? `"${step.starts}…"` : want}, got ${JSON.stringify(got)}`)
    } else if (step.see) {
      const there = await page.getByText(step.see).first().waitFor({ state: 'visible', timeout: PATIENCE }).then(() => true, () => false)
      if (there) pass(`sees "${step.see}"`)
      else fail(`does not see "${step.see}"`)
    }
  } catch (error) {
    fail(`${JSON.stringify(step)}: ${String(error).split('\n')[0]}`)
  }
}
console.log(problems.length ? `console problems:\n${problems.join('\n')}` : 'no console errors')
console.log(failed ? `${failed} FAILED` : 'all steps passed')
await browser.close()
process.exit(failed || problems.length ? 1 : 0)
