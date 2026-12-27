import 'server-only'
import { listBuiltinXps } from '@/domain/xps/playable'
import { parseXpRef } from '@/domain/xps/ref'
import type { Client } from '@/es/store'

/**
 * What the levels behind these references are called.
 *
 * For the app's battle lobby, whose rows say "Boxing" where an xo match says
 * its ground. Names only, so no level is opened: a file we ship is in the list
 * `listBuiltinXps` already keeps, and a project's name is a column. A reference
 * nothing answers to - a level since removed - is left out, and the row says
 * what it can.
 */
export async function xpNames(
  supabase: Client,
  refs: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  const names = new Map<string, string>()
  const projects = new Map<string, string[]>()
  let builtins = false

  for (const ref of new Set(refs)) {
    const parsed = parseXpRef(ref)
    if (!parsed) continue
    if (parsed.kind === 'builtin') builtins = true
    // One project at two versions is two references with one name.
    else projects.set(parsed.xpId, [...(projects.get(parsed.xpId) ?? []), ref])
  }

  if (builtins) {
    for (const level of await listBuiltinXps()) {
      if (refs.includes(level.ref)) names.set(level.ref, level.name)
    }
  }

  if (projects.size > 0) {
    const { data } = await supabase
      .from('xps_read_model')
      .select('id, name')
      .in('id', [...projects.keys()])
    for (const row of data ?? []) {
      for (const ref of projects.get(row.id) ?? []) names.set(ref, row.name)
    }
  }

  return names
}
