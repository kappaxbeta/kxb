'use client'

import { useState } from 'react'
import { PLAIN } from '@kxb/gamepad/wiring'
import type { SavedWiring } from '@/domain/gamepad/wirings'
import { DeviceCard } from './device-card'
import { BUTTON } from './style'
import { useRawPads } from './use-raw-pads'

/** The one for every joystick nobody has named. It is always here, saved or not. */
const ANY = 'any-joystick'

export function Devices({ saved, canWrite }: { saved: readonly SavedWiring[]; canWrite: boolean }) {
  const pads = useRawPads()
  const [added, setAdded] = useState<readonly string[]>([])
  const any = saved.find((one) => !one.wiring.match)
  const named = saved.filter((one) => one.wiring.match)
  const fresh = added.filter((id) => !saved.some((one) => one.id === id))

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm text-neutral-400" role="status">
          {pads.length === 0
            ? 'Nothing is plugged in. If something is, press one of its buttons.'
            : pads.map((pad) => `${pad.id}${pad.known ? ' (your browser knows this one)' : ''}`).join(', ')}
        </p>
      </div>
      <DeviceCard key={any?.id ?? ANY} id={any?.id ?? ANY} map={any?.wiring ?? PLAIN} saved={any !== undefined} pads={pads} canWrite={canWrite} everybody />
      {named.map((one) => (
        <DeviceCard key={one.id} id={one.id} map={one.wiring} saved pads={pads} canWrite={canWrite} />
      ))}
      {fresh.map((id) => (
        <DeviceCard key={id} id={id} map={{ ...PLAIN, name: '' }} saved={false} pads={pads} canWrite={canWrite} onDrop={() => setAdded((all) => all.filter((one) => one !== id))} />
      ))}
      {canWrite && (
        <button type="button" className={BUTTON} onClick={() => setAdded((all) => [...all, `joystick-${crypto.randomUUID().slice(0, 8)}`])}>
          Add a joystick by name
        </button>
      )}
    </section>
  )
}
