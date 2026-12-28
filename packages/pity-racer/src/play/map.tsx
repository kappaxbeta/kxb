import { useMemo } from 'react'
import { t } from '../german'
import { paintOf } from '../scene'
import { readName, type Course } from '../track'
import type { Standing } from './view'

/** The course from above, small, with everybody on it. Loopings are drawn as what they are: a ring. */
export function CourseMap({ course, cars = [], className }: { course: Course; cars?: readonly Standing[]; className?: string }) {
  const { road, mood } = course
  const drawn = useMemo(() => {
    const xs = road.at.map((p) => p[0])
    const zs = road.at.map((p) => p[2])
    const [left, right, top, low] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    const size = Math.max(right - left, low - top)
    const place = (index: number): [number, number] => {
      const p = road.at[((index % road.count) + road.count) % road.count]
      return [50 + ((p[0] - (left + right) / 2) / size) * 88, 50 + ((p[2] - (top + low) / 2) / size) * 88]
    }
    const path = `${Array.from({ length: Math.ceil(road.count / 6) }, (_, n) => {
      const [x, y] = place(n * 6)
      return `${n === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    }).join('')}Z`
    const loops: [number, number][] = []
    road.stunt.forEach((stunt, index) => {
      if (stunt !== 'loop' || road.stunt[(index - 1 + road.count) % road.count] === 'loop') return
      let long = 0
      while (road.stunt[(index + long) % road.count] === 'loop') long += 1
      loops.push(place(index + Math.floor(long / 2)))
    })
    return { path, loops, place }
  }, [road])

  const [startX, startY] = drawn.place(0)
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={t('Map of {name}', { name: readName(course.name) })}>
      <path d={drawn.path} fill="none" stroke={mood.left} strokeOpacity="0.35" strokeWidth="5" strokeLinejoin="round" />
      <path d={drawn.path} fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      {drawn.loops.map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r="3.6" fill="#07031a" stroke={mood.sunTop} strokeWidth="1.5" />
      ))}
      <rect x={startX - 2} y={startY - 2} width="4" height="4" fill={mood.right} />
      {[...cars].reverse().map((car) => {
        const [x, y] = drawn.place(Math.round(car.round * road.count))
        return <circle key={car.id} cx={x} cy={y} r={car.me ? 4 : 2.8} fill={paintOf(car.slot)} stroke={car.me ? '#fff' : '#07031a'} strokeWidth={car.me ? 1.4 : 0.8} />
      })}
    </svg>
  )
}
