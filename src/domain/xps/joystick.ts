import { parseXpRef } from '@/domain/xps/ref'

/**
 * The games that play with a joystick and buttons, start to finish.
 *
 * A physical one: the stick on an arcade cabinet as much as a gamepad. The two
 * are not the same promise. A browser recognises a gamepad and names its
 * buttons; a cabinet's stick usually arrives as a bare list of axes, and a game
 * that only reads the recognised kind does nothing at all with it. A game here
 * takes both, and can be started and left without a keyboard or a mouse.
 *
 * A list and not a field on the document, for the reason `ARCADE_XPS` is one: a
 * cartridge's document says which game to open and nothing about what that game
 * listens to, so somebody has to have picked up a stick and found out.
 *
 * It puts a sticker on the front of the cartridge. A game goes on this list in
 * the change that teaches it the stick, never before - which is why it starts
 * empty.
 */
export const JOYSTICK_XPS: readonly string[] = []

export function takesJoystick(
  reference: string,
  games: readonly string[] = JOYSTICK_XPS,
): boolean {
  const parsed = parseXpRef(reference)
  return parsed?.kind === 'builtin' && games.includes(parsed.id)
}
