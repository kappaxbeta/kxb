import { PadIcon } from './pad-icon'
import './pad.css'

/** On a game that can be played with a gamepad. `label` says so in the page's language. */
export function PadSticker({ label, className = '' }: { label: string; className?: string }) {
  return (
    <span className={`pad-sticker ${className}`}>
      <PadIcon size={16} />
      {label}
    </span>
  )
}
