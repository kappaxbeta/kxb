import 'server-only'
import { env } from '@/lib/env'
import { jwsPayload, signJwt } from './jwt'
import type { StoreCheck } from './purchase'

/**
 * Is this App Store transaction real? Asked of Apple, never of the phone.
 *
 * ---------------------------------------------------------------------------
 * Why the phone sends an id and not a receipt
 * ---------------------------------------------------------------------------
 * StoreKit 2 does hand the app a signed transaction, and it could be sent here
 * and verified against Apple's certificate chain. But that is a root
 * certificate to pin and a chain to walk, and the App Store Server API already
 * answers the same question over TLS: "this transaction id - what is it?". The
 * answer is the store's own record, which is also the only place a refund
 * shows up. So the phone sends `transactionId`, and the trust is Apple's.
 *
 * ---------------------------------------------------------------------------
 * Production first, then sandbox
 * ---------------------------------------------------------------------------
 * Apple's own advice. TestFlight and Xcode builds buy in the sandbox, and a
 * sandbox transaction is a 404 in production. A sandbox purchase still grants
 * bucks - which is what makes TestFlight testable - and App Review buys in the
 * sandbox too, so refusing it would fail review.
 */

const HOSTS = [
  'https://api.storekit.itunes.apple.com',
  'https://api.storekit-sandbox.itunes.apple.com',
] as const

interface TransactionPayload {
  transactionId: string
  bundleId: string
  productId: string
  type: string
  appAccountToken?: string
  revocationDate?: number
}

export async function checkAppleTransaction(transactionId: string): Promise<StoreCheck> {
  const config = env.appleIap()
  if (!config) {
    return { ok: false, reason: 'unconfigured', message: 'App Store purchases are not set up on this server yet.' }
  }

  const now = Math.floor(Date.now() / 1000)
  const token = signJwt(
    'ES256',
    config.privateKey,
    { kid: config.keyId },
    { iss: config.issuerId, iat: now, exp: now + 600, aud: 'appstoreconnect-v1', bid: config.bundleId },
  )

  /*
   * Production said something other than "not here". Seen on 2026-12-06 with
   * a fresh key: production answered 401 while the sandbox accepted the same
   * token - the app was not live yet. A TestFlight purchase is a sandbox one,
   * so it must still be asked there; and if the sandbox does not know it
   * either, the honest answer is "could not check", not "no such purchase":
   * a refusal makes the phone finish the transaction, and a real purchase
   * finished unconfirmed is money taken for nothing.
   */
  let productionFailed = false

  for (const host of HOSTS) {
    let response: Response
    try {
      response = await fetch(`${host}/inApps/v1/transactions/${encodeURIComponent(transactionId)}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
    } catch {
      return { ok: false, reason: 'unavailable', message: 'The App Store did not answer. Try again in a moment.' }
    }

    // Not here - which for production means "maybe sandbox".
    if (response.status === 404) continue

    if (!response.ok && host === HOSTS[0]) {
      console.warn(`[stores] apple ${host} answered ${response.status} for ${transactionId}, asking the sandbox`)
      productionFailed = true
      continue
    }

    if (!response.ok) {
      console.warn(`[stores] apple ${host} answered ${response.status} for ${transactionId}`)
      return { ok: false, reason: 'unavailable', message: 'The App Store did not confirm that purchase yet.' }
    }

    const { signedTransactionInfo } = (await response.json()) as { signedTransactionInfo: string }
    const transaction = jwsPayload<TransactionPayload>(signedTransactionInfo)

    if (transaction.bundleId !== config.bundleId) {
      return { ok: false, reason: 'refused', message: 'That purchase was made in a different app.' }
    }
    if (transaction.revocationDate) {
      return { ok: false, reason: 'refused', message: 'That purchase was refunded.' }
    }

    return {
      ok: true,
      purchase: {
        store: 'apple',
        transactionId: transaction.transactionId,
        productId: transaction.productId,
        accountId: transaction.appAccountToken?.toLowerCase() ?? null,
      },
    }
  }

  if (productionFailed) {
    return { ok: false, reason: 'unavailable', message: 'The App Store did not confirm that purchase yet.' }
  }
  return { ok: false, reason: 'refused', message: 'The App Store has no such purchase.' }
}
