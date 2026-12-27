'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { recordBackofficeAction } from '@/domain/backoffice/audit'
import { requireBackofficeSection } from '@/lib/backoffice'

const saleSchema = z.object({
  onSale: z.boolean(),
  bucks: z.number().int().min(1).max(50),
})

/**
 * Set whether an extra space can be bought, and for how many bucks.
 *
 * Written as the service role because `space_sales` has no write policy: a
 * browser that could reach this row could set its own price.
 */
export async function saveSpaceSale(input: {
  onSale: boolean
  bucks: number
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = saleSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Pick a whole number of bucks from 1 to 50.' }

  const { user, admin } = await requireBackofficeSection('pricing', 'write')
  const { onSale, bucks } = parsed.data

  const { error } = await admin
    .from('space_sales')
    .upsert({ id: true, on_sale: onSale, bucks, updated_at: new Date().toISOString() })

  if (error) return { ok: false, error: `Could not save the price: ${error.message}` }

  await recordBackofficeAction({
    actor: user,
    section: 'pricing',
    action: 'space.price',
    summary: onSale
      ? `Extra spaces cost ${bucks} ${bucks === 1 ? 'buck' : 'bucks'}`
      : 'Took extra spaces off sale',
    detail: { onSale, bucks },
  })

  // Everywhere that quotes it: here, the picker, and the start page.
  revalidatePath('/', 'layout')
  return { ok: true }
}
