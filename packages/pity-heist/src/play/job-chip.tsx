import { t } from '../german'
import { JOBS, type Job } from '../rules'
import { JOB_COLOURS } from '../scene'
import { JOB_NAMES } from './lines'

const DRAWN: Record<Job, string> = {
  eyes: 'M2 12c4-7 16-7 20 0c-4 7-16 7-20 0zM12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 0 0 0-6.8z',
  keys: 'M8 6a5 5 0 1 0 4.6 7H15v3h3v-3h4v-3H12.6A5 5 0 0 0 8 6zm0 3.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 0 1 0-3.2z',
  hands: 'M5 9h14l1.5 11h-17zM8.5 9V7a3.5 3.5 0 0 1 7 0v2h-2V7a1.5 1.5 0 0 0-3 0v2z',
}

/** What somebody does, as a picture and a word in its colour. */
export function JobChip({ job, small = false }: { job: Job; small?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', verticalAlign: 'bottom', gap: '0.35em', color: JOB_COLOURS[job], whiteSpace: 'nowrap' }}>
      <svg viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="currentColor" fillRule="evenodd" aria-hidden="true">
        <path d={DRAWN[job]} />
      </svg>
      {small ? <span className="sr-only">{t.any(JOB_NAMES[job])}</span> : t.any(JOB_NAMES[job])}
    </span>
  )
}

export const inOrder = (jobs: readonly Job[]): Job[] => JOBS.filter((job) => jobs.includes(job))
