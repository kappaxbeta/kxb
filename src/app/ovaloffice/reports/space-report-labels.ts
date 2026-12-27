/**
 * What each space-report reason reads as in the backoffice queue.
 *
 * Its own small file because the queue is a client component and the reason
 * list's home (`domain/moderation/space-reports.ts`) is server-only. Kept in
 * step with `SPACE_REPORT_REASONS` there - the phone's sheet draws the same
 * words from the contract.
 */
export const SPACE_REPORT_LABELS: Record<string, string> = {
  offensive: 'Offensive or explicit content',
  harassment: 'Harassment or hate',
  spam: 'Spam or scam',
  other: 'Something else',
}
