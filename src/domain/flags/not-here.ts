import type { FeatureKey } from '@/domain/flags/keys'

/**
 * Features whose pages stay upstream.
 *
 * The switches are in the shared list and in every database that was seeded
 * before 0.5.0, some of them on. The pages behind them are not in this
 * repository, so an "on" here would only draw a menu link to a 404.
 */
export const NOT_HERE: ReadonlySet<FeatureKey> = new Set<FeatureKey>(['xo_universe', 'channels'])
