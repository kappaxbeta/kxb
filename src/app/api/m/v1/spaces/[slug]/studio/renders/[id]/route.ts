import { NextResponse } from 'next/server'
import type { RenderResponse } from '@kxb/api'
import { isSettled, renderUrl } from '@/domain/renders/jobs'
import { findRenderJob } from '@/domain/renders/queries'
import { env } from '@/lib/env'
import { apiError, requireBearerTenant } from '@/lib/mobile/auth'

/**
 * One render, for a caller polling it.
 *
 * Gated on `scenes`, matching the list route: `renders` gates asking for new
 * work, not reading a job this space already asked for.
 *
 * `findRenderJob` leans on row level security, but RLS admits a row this
 * space's *members* may see, which is not the same question as "did this
 * space ask for it" - a job requested from another space entirely is not
 * this studio's business even if a policy elsewhere would show it. The
 * `tenantId` check redraws that line explicitly.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params

  const door = await requireBearerTenant(request, slug, { guests: false })
  if (!door.ok) return door.response

  const { supabase, tenant, features } = door.context
  if (!features.scenes) return apiError('notFound', 404, 'No such space.')

  const job = await findRenderJob(supabase, id)
  if (!job || job.tenantId !== tenant.id) {
    return apiError('notFound', 404, 'No such render.')
  }

  const body: RenderResponse = {
    render: {
      id: job.id,
      status: job.status,
      settled: isSettled(job.status),
      attempts: job.attempts,
      width: job.width,
      height: job.height,
      sceneId: job.sceneId,
      error: job.error,
      url: job.storagePath ? renderUrl(env.supabaseUrl(), job.storagePath) : null,
      createdAt: job.createdAt,
      finishedAt: job.finishedAt,
    },
  }

  return NextResponse.json(body, { headers: { 'cache-control': 'no-store' } })
}
