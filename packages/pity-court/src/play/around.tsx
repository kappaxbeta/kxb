import type { ReactNode } from 'react'

/** A sentence with `{who}` in it, and who that is in bold. Where in the sentence they stand is the language's business. */
export function Around({ sentence, children }: { sentence: string; children: ReactNode }) {
  const [before, after] = sentence.split('{who}')
  return (
    <>
      {before}
      <b>{children}</b>
      {after}
    </>
  )
}
