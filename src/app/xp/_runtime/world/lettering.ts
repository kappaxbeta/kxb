/**
 * The face every word inside a level is drawn in.
 *
 * Named, because leaving `font` off a drei `<Text>` is not "the default font",
 * it is a download: troika ships with no face of its own and asks a public CDN
 * for one the first time it draws. That sent every player's address to somebody
 * else's server, and on a machine with no internet - an arcade cabinet, a
 * school network - the answer never came. drei suspends until it does, so the
 * price of one missing font was an empty level.
 *
 * The regular Geist cut is in `public/` anyway, for the link previews. It has
 * Latin and Cyrillic, which is every language the app speaks. A glyph it lacks
 * (an emoji on a sign) still goes looking outside, and offline that one label
 * stays blank.
 */
export const LEVEL_FONT = '/font/Geist-Regular.ttf'
