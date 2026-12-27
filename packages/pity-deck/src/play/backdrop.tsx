import { useEffect, useRef } from 'react'
import { startSky, type Sky } from '../scene/sky'
import styles from './table.module.css'

/** The sky, told which act it is. The sun is not in it while you are fighting the sun. */
export function Backdrop({ act, sun }: { act: number; sun: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sky = useRef<Sky | null>(null)
  useEffect(() => {
    if (!canvas.current) return
    const started = startSky(canvas.current)
    sky.current = started
    return () => started.dispose()
  }, [])
  useEffect(() => sky.current?.act(act, sun), [act, sun])
  return <canvas ref={canvas} className={styles.sky} aria-hidden="true" />
}
