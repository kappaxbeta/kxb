'use client'

import dynamic from 'next/dynamic'

/**
 * The live preview, fetched when somebody first looks at something.
 *
 * A dynamic import is what keeps three.js out of every page that merely *has* a
 * chooser on it, which is most of the time a page nobody opens one on.
 */
export const Preview = dynamic(
  () => import('@/app/components/chooser/preview-stage').then((module) => module.PreviewStage),
  {
    ssr: false,
    loading: () => (
      <p className="grid h-full place-items-center text-xs text-muted-foreground">Setting up…</p>
    ),
  },
)
