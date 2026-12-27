import { describe, expect, test } from 'bun:test'
import { priceNextSpace } from '@/domain/billing/space-price'

const base = {
  owned: 0,
  bought: 0,
  comped: 0,
  free: 1,
  sale: { onSale: true, bucks: 5 },
  held: 2,
}

describe('priceNextSpace', () => {
  test('the first is free and the second is not', () => {
    expect(priceNextSpace(base)).toEqual({ kind: 'free' })
    expect(priceNextSpace({ ...base, owned: 1 })).toEqual({ kind: 'costs', bucks: 5, held: 2 })
  })

  test('buying one does not make the one after it free', () => {
    expect(priceNextSpace({ ...base, owned: 2, bought: 1 }).kind).toBe('costs')
  })

  test('a bought space does not use up the free one', () => {
    expect(priceNextSpace({ ...base, owned: 1, bought: 1 })).toEqual({ kind: 'free' })
  })

  test('somebody who already owns several pays for one, not for all of them', () => {
    expect(priceNextSpace({ ...base, owned: 4 })).toEqual({ kind: 'costs', bucks: 5, held: 2 })
  })

  test('off sale refuses an extra space and never the first', () => {
    const sale = { onSale: false, bucks: 5 }
    expect(priceNextSpace({ ...base, owned: 1, sale })).toEqual({ kind: 'closed' })
    expect(priceNextSpace({ ...base, sale })).toEqual({ kind: 'free' })
  })

  test('a comped account keeps what an operator gave it', () => {
    expect(priceNextSpace({ ...base, owned: 40, comped: null })).toEqual({ kind: 'free' })
    expect(priceNextSpace({ ...base, owned: 2, comped: 2 })).toEqual({ kind: 'free' })
    expect(priceNextSpace({ ...base, owned: 3, comped: 2 }).kind).toBe('costs')
  })
})
