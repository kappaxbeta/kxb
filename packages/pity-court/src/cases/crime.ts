/**
 * What somebody can be charged with.
 *
 * `crime` finishes "Ann is charged with …", so it starts with an -ing word and
 * has no full stop. `evidence` is read out under it, and is there to give a
 * person with an empty head something to argue against.
 *
 * Nothing in here is about how anybody looks, what they believe or who they
 * love: the accused is a real friend sitting in the room.
 */
export type Crime = { crime: string; evidence: string }
