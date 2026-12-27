import Link from 'next/link'
import { SpaceSaleForm } from '@/app/ovaloffice/pricing/space-sale-form'
import { readSpaceSale } from '@/domain/billing/spaces'
import { requireBackofficeSection } from '@/lib/backoffice'

export const dynamic = 'force-dynamic'

/** What a space costs after the free one. The whole of the pricing there is. */
export default async function SpacePricePage() {
  const { admin } = await requireBackofficeSection('pricing')
  const sale = await readSpaceSale(admin)

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Extra spaces</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Everybody owns one space for free. This is what another one costs, paid once. How many
          people fit in a space is set in{' '}
          <Link href="/ovaloffice/access" className="underline underline-offset-2">
            Access &amp; Applications
          </Link>
          .
        </p>
      </div>

      <SpaceSaleForm sale={sale} />
    </div>
  )
}
