/**
 * Is this address a game and nothing else?
 *
 * The pages where one game has the whole window: the ones with an address of
 * their own, and any level played from the shop front. They wear no site
 * chrome, so two things have to know them - the contact pill, which would sit
 * on a button, and whoever wonders why there is a latch on the left.
 *
 * Not the ones inside a space. Those have the space's rail around them.
 */
const GAMES = [/^\/experiment\/(pity-[a-z]+|bowling|kappa-jungle-run|kappa-digital)$/, /^\/browse\/xp\/[^/]+\/play$/, /^\/xp\/(?!new$)[^/]+$/]

export const isGamePage = (pathname: string): boolean => GAMES.some((game) => game.test(pathname))
