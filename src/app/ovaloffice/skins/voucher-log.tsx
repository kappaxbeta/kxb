'use client'

import type { VoucherAdminRow } from '@/domain/skins/queries'

/**
 * Bucks: where they came from and what became of them.
 *
 * The full list rather than the unspent ones, because the question support
 * actually gets is "was this code ever real" - and a log that hides spent
 * codes cannot answer it.
 *
 * Making new ones is `mint-bucks.tsx`, at the top of the page.
 */

/** Where a voucher came from, in the order somebody meets them. */
const SOURCE_LABEL: Record<string, string> = {
  subscription: 'monthly',
  backoffice: 'minted',
  gift: 'gifted',
  purchase: 'bought',
}

export function VoucherLog({ vouchers }: { vouchers: VoucherAdminRow[] }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">KXB bucks</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          One buck buys a regular skin; a super skin takes two. Money buys
          bucks, bucks buy everything on the shelf. A code is a bearer token
          until somebody redeems it — anybody who has the string can claim it,
          which is what makes gifting work and an uncopied mint a waste.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">From</th>
              <th className="px-3 py-2 font-medium">State</th>
              <th className="px-3 py-2 font-medium">Minted</th>
            </tr>
          </thead>
          <tbody>
            {vouchers.map((voucher) => (
              <tr key={voucher.id} className="border-b border-border last:border-0">
                <td className="px-3 py-2 font-mono text-xs">{voucher.code}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {SOURCE_LABEL[voucher.source] ?? voucher.source}
                </td>
                <td className="px-3 py-2 text-xs">
                  {voucher.spentOn ? (
                    <span className="text-muted-foreground">
                      spent on <span className="font-mono">{voucher.spentOn}</span>
                    </span>
                  ) : voucher.claimed ? (
                    <span className="text-emerald-600">claimed</span>
                  ) : (
                    <span className="text-amber-600">
                      in flight · {voucher.bucks} {voucher.bucks === 1 ? 'buck' : 'bucks'}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs tabular-nums text-muted-foreground">
                  {new Date(voucher.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {vouchers.length === 0 && (
          <p className="px-3 py-4 text-sm text-muted-foreground">
            No vouchers yet. Create one at the top, or wait for the first
            subscription month to post one.
          </p>
        )}
      </div>
    </section>
  )
}
