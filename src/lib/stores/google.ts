import 'server-only'
import { env } from '@/lib/env'
import { signJwt } from './jwt'
import type { StoreCheck } from './purchase'

/**
 * Is this Google Play purchase real? Asked of the Play Developer API.
 *
 * ---------------------------------------------------------------------------
 * Consumed here, not only on the phone
 * ---------------------------------------------------------------------------
 * A Play purchase nobody acknowledges within three days is refunded by Google
 * on its own. The phone does finish the transaction once the grant comes
 * back, but "the phone does it" is a promise that breaks the first time the
 * app is killed between the two. So once the bucks are in the wallet the
 * server consumes the purchase itself (`consumeGooglePurchase`), and the
 * phone's own finish becomes a harmless second attempt.
 */

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications'

interface ProductPurchase {
  /** 0 purchased, 1 cancelled, 2 pending. */
  purchaseState: number
  orderId?: string
  obfuscatedExternalAccountId?: string
}

async function accessToken(): Promise<string | null> {
  const config = env.googlePlay()
  if (!config) return null

  const now = Math.floor(Date.now() / 1000)
  const assertion = signJwt('RS256', config.privateKey, {}, {
    iss: config.clientEmail,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 600,
  })

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    cache: 'no-store',
  })
  if (!response.ok) {
    console.warn(`[stores] google token exchange answered ${response.status}`)
    return null
  }
  return ((await response.json()) as { access_token: string }).access_token
}

function purchaseUrl(productId: string, purchaseToken: string): string | null {
  const config = env.googlePlay()
  if (!config) return null
  return `${API}/${encodeURIComponent(config.packageName)}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`
}

export async function checkGooglePurchase(productId: string, purchaseToken: string): Promise<StoreCheck> {
  const url = purchaseUrl(productId, purchaseToken)
  if (!url) {
    return { ok: false, reason: 'unconfigured', message: 'Google Play purchases are not set up on this server yet.' }
  }

  let response: Response
  try {
    const token = await accessToken()
    if (!token) {
      return { ok: false, reason: 'unavailable', message: 'Google Play did not let this server in. Try again later.' }
    }
    response = await fetch(url, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' })
  } catch {
    return { ok: false, reason: 'unavailable', message: 'Google Play did not answer. Try again in a moment.' }
  }

  // Play answers 400 for a token it never issued, not 404.
  if (response.status === 400 || response.status === 404 || response.status === 410) {
    return { ok: false, reason: 'refused', message: 'Google Play has no such purchase.' }
  }
  if (!response.ok) {
    console.warn(`[stores] google answered ${response.status} for ${productId}`)
    return { ok: false, reason: 'unavailable', message: 'Google Play did not confirm that purchase yet.' }
  }

  const purchase = (await response.json()) as ProductPurchase

  if (purchase.purchaseState === 2) {
    return { ok: false, reason: 'unavailable', message: 'That payment is still pending.' }
  }
  if (purchase.purchaseState !== 0) {
    return { ok: false, reason: 'refused', message: 'That purchase was cancelled.' }
  }

  return {
    ok: true,
    purchase: {
      store: 'google',
      // A test purchase from a licence tester has no orderId; its token is
      // still unique, and still what a replay would collide on.
      transactionId: purchase.orderId ?? `token:${purchaseToken}`,
      productId,
      accountId: purchase.obfuscatedExternalAccountId?.toLowerCase() ?? null,
    },
  }
}

/**
 * Mark a granted purchase used. Failure is logged, not raised: the bucks are
 * already in the wallet, and the phone's own finish is the second attempt.
 */
export async function consumeGooglePurchase(productId: string, purchaseToken: string): Promise<void> {
  const url = purchaseUrl(productId, purchaseToken)
  const token = url ? await accessToken().catch(() => null) : null
  if (!url || !token) return

  const response = await fetch(`${url}:consume`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  }).catch(() => null)

  if (response && !response.ok) {
    console.warn(`[stores] google consume answered ${response.status} for ${productId}`)
  }
}
