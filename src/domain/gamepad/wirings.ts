import { readWiring, type Wiring } from '@kxb/gamepad/wiring'
import type { Client } from '@/es/store'

export interface SavedWiring {
  id: string
  wiring: Wiring
}

/** How each joystick somebody has written down is wired. */
export async function readWirings(supabase: Client): Promise<SavedWiring[]> {
  const { data, error } = await supabase.from('joystick_wirings').select('id, wiring').order('id')
  if (error) throw new Error(`Failed to read how joysticks are wired: ${error.message}`)
  return (data ?? []).flatMap((row) => {
    const wiring = readWiring(row.wiring)
    return wiring ? [{ id: row.id, wiring }] : []
  })
}
