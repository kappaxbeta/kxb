/**
 * A press on something on the page, as the Enter key would have done it: the key
 * and then, unless somebody took it for themselves, the click. Most buttons wait
 * for the click, but one that is dragged from answers the key.
 */
export function press(element: HTMLElement): void {
  if (element instanceof HTMLSelectElement) {
    const next = [...element.options].findIndex((option, at) => at > element.selectedIndex && !option.disabled)
    element.selectedIndex = Math.max(0, next)
    return changed(element)
  }
  // The games listen for keys on the window. Theirs is not the Enter that was meant.
  const quiet = (event: Event) => event.stopPropagation()
  const enter = (type: 'keydown' | 'keyup') => element.dispatchEvent(new KeyboardEvent(type, { code: 'Enter', key: 'Enter', bubbles: true, cancelable: true }))
  document.addEventListener('keydown', quiet)
  document.addEventListener('keyup', quiet)
  if (enter('keydown')) element.click()
  enter('keyup')
  document.removeEventListener('keydown', quiet)
  document.removeEventListener('keyup', quiet)
}

/** Pushes a slider along. False for anything that is not one. */
export function slide(element: HTMLElement, by: 1 | -1): boolean {
  if (!(element instanceof HTMLInputElement) || element.type !== 'range') return false
  const [least, most, step] = [Number(element.min || 0), Number(element.max || 100), Number(element.step) || 0]
  // A slider with a hundred stops would take a hundred pushes.
  const stops = step > 0 ? Math.max(1, Math.round((most - least) / step / 20)) : 1
  if (by > 0) element.stepUp(stops)
  else element.stepDown(stops)
  changed(element)
  return true
}

function changed(element: HTMLElement): void {
  element.dispatchEvent(new Event('input', { bubbles: true }))
  element.dispatchEvent(new Event('change', { bubbles: true }))
}
