import { spoken } from '@kxb/tongue'
import { t } from '../german'
import { HOUSES, invest, nextStage, ROOFTOPS, WALLS } from '../village'
import type { Office } from './office'

/** Building the player's own house, a handful of bits at a time. */
export class Builder {
  constructor(private office: Office) {}

  pay(bits: number): void {
    const { office } = this
    const village = office.village()
    const next = nextStage(village)
    const { took, built } = invest(village, bits)
    if (took === 0) return office.sound.play('no')
    const [{ x, z }] = HOUSES
    office.burst('#fffb96', built ? 90 : 24, { x, y: built ? 3 : 1.5, z: z + 3 })
    office.sound.play(built ? 'bar' : 'build')
    office.changed()
    if (built && next) office.say(t('Built: {stage}. It is a good deal larger on the inside.', { stage: spoken() === 'de' ? t.any(next.name) : next.name.toLowerCase() }))
  }
  wall(index: number): void {
    this.office.village().home.wall = index % WALLS.length
    this.dress()
  }
  roof(index: number): void {
    this.office.village().home.roof = index % ROOFTOPS.length
    this.dress()
  }
  paper(index: number): void {
    this.office.village().room = index
    this.dress()
  }
  private dress(): void {
    this.office.sound.play('turn')
    this.office.changed()
  }
}
