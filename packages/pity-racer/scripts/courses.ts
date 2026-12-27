import { attempt, growCourse } from '../src/track'

/** How hard the generator works, and what comes out. `bun packages/pity-racer/scripts/courses.ts 200` */
const many = Number(process.argv[2] ?? 100)
const tries: number[] = []
const shapes: Record<string, number> = {}
let slow = 0
let loops = 0
let twists = 0
const long: number[] = []
let sharp = 0
for (let index = 0; index < many; index += 1) {
  const seed = index * 104729
  const begun = performance.now()
  const { tries: took } = attempt(seed)
  slow = Math.max(slow, performance.now() - begun)
  tries.push(took)
  const course = growCourse(seed)
  shapes[course.shape] = (shapes[course.shape] ?? 0) + 1
  loops += course.loops
  twists += course.twists
  long.push(course.road.length)
  sharp = Math.max(sharp, ...course.road.bend.map(Math.abs))
}
tries.sort((a, b) => a - b)
console.log({
  many,
  tries: { median: tries[many >> 1], worst: tries.at(-1) },
  slowestMs: Math.round(slow),
  shapes,
  loops: loops / many,
  twists: twists / many,
  length: [Math.round(Math.min(...long)), Math.round(Math.max(...long))],
  tightestRadius: Math.round(1 / sharp),
})
