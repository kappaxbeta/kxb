/**
 * Whether moving is also allowed to turn the camera.
 *
 * Three modes, and the words name what the *movement input* does to the camera
 * rather than what the camera does, because that is the choice being made:
 *
 * - `'orbit'` is the phone app's: the camera circles you, and the body turns to
 *   face wherever you push it. See `./orbit`. The lounge's default, and the
 *   lounge's only - an XP level owns its own camera, so it reads the other two
 *   through `useDriveMode`.
 * - `'free'` is the arrangement every scene used to have: the stick (or WASD)
 *   moves you and the camera is its own control - a drag on glass, the mouse
 *   under a pointer lock. Two hands, and precise.
 * - `'steer'` hands the camera to the movement input as well: push the stick
 *   somewhere and the camera swings round to follow, so the direction you
 *   pushed becomes forward. One thumb does everything, which is the whole
 *   point - "moving the peep and the camera needs both hands" was the request
 *   this exists to answer. The dedicated look control keeps working on top,
 *   for the glance the stick cannot express.
 *
 * Kept per device rather than on the profile, exactly like the handedness in
 * `./hand` and for the same reason: it is a fact about the hardware in
 * somebody's hands. A phone held one-handed on a train and the same account at
 * a desk with a mouse are allowed different answers.
 *
 * Unlike the hand there is no "never asked" state to preserve - nobody is
 * gated on this question. Whatever is in storage short of a real answer simply
 * means the default.
 */
export type CameraMode = 'orbit' | 'free' | 'steer'

/** The modes a scene with its own camera can honour. */
export type DriveMode = Exclude<CameraMode, 'orbit'>

export const CAMERA_MODE_STORAGE_KEY = 'unkown.camera'

/**
 * The app's, so a world drives the same in a browser as it does on the phone.
 *
 * It was `'free'`, which is still here one tap away. Anybody who ever picked a
 * mode keeps the one they picked: this is only the answer for people who were
 * never asked.
 */
export const DEFAULT_CAMERA_MODE: CameraMode = 'orbit'

/** Read anything at all and never throw. Not one of the words means unset. */
export function parseCameraMode(raw: unknown): CameraMode | null {
  return raw === 'orbit' || raw === 'free' || raw === 'steer' ? raw : null
}

export function loadCameraMode(): CameraMode | null {
  if (typeof window === 'undefined') return null

  try {
    return parseCameraMode(window.localStorage.getItem(CAMERA_MODE_STORAGE_KEY))
  } catch {
    // Safari's private mode, a full quota, a profile with site data blocked.
    // The player gets the default and can flip it again from the panel.
    return null
  }
}

export function saveCameraMode(mode: CameraMode): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(CAMERA_MODE_STORAGE_KEY, mode)
  } catch {
    // The choice still applies for this session; it just will not survive the
    // reload, which is the honest failure here.
  }
}
