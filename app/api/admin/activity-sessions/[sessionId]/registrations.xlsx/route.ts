// Excel (.xlsx) download for an activity session's registrations.
//
// The CSV route next to this one flattens everything into one wide sheet. This
// one builds a proper workbook (Summary / All Entries / Contributors / one sheet
// per content type, with clickable file links) — see lib/server/registrationsXlsx.ts.
// Same auth and same row filter as the CSV: completed registrations only.

import { supabaseAdmin } from '@/lib/supabase'
import { NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/api/admin-auth'
import { apiError } from '@/lib/api/response'
import { normalizeUploadUrlsDeep } from '@/lib/uploadUrl'
import { buildRegistrationsWorkbook } from '@/lib/server/registrationsXlsx'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ sessionId: string }> }

export async function GET(_req: NextRequest, ctx: Ctx) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const { sessionId } = await ctx.params
  if (!sessionId) return apiError('sessionId is required.', 400)

  const [{ data: session }, { data: graph }, { data: categories }, { data: regs, error: rErr }] = await Promise.all([
    supabaseAdmin.from('activity_sessions').select('title').eq('id', sessionId).maybeSingle(),
    supabaseAdmin.from('form_graphs').select('id').eq('owner_kind', 'activity').eq('owner_id', sessionId).maybeSingle(),
    supabaseAdmin.from('activity_reg_categories')
      .select('id, parent_id, name, form_field_schema')
      .eq('activity_session_id', sessionId),
    supabaseAdmin.from('activity_registrations')
      .select('id, member_id, form_node_id, form_graph_id, submitted_node_ids, category_id, full_name, phone, email, college, college_roll, hsc_session, division, project_name, custom_answers, team_members, team_name, payment_status, created_at')
      .eq('activity_session_id', sessionId)
      .not('completed_at', 'is', null)
      .order('created_at', { ascending: true })
      .limit(20000),
  ])
  if (rErr) return apiError(rErr, 400)

  let nodes: any[] = []
  if (graph) {
    const { data } = await supabaseAdmin
      .from('form_nodes').select('id, label, parent_id, is_terminal, fields, behavior').eq('graph_id', graph.id)
    nodes = data || []
  }

  // This route builds a raw response, so it has to run the upload-URL safety
  // net itself (apiOk does it for JSON routes). Also scrub password hashes from
  // team members, same as the CSV route.
  const cleaned = (normalizeUploadUrlsDeep(regs) || []).map((r: any) => ({
    ...r,
    team_members: Array.isArray(r.team_members)
      ? r.team_members.map((m: any) => {
          if (!m || typeof m !== 'object') return m
          const { password_hash, passwordHash, ...rest } = m
          return rest
        })
      : r.team_members,
  }))

  const buf = await buildRegistrationsWorkbook({
    title: (session as any)?.title || 'Registrations',
    regs: cleaned,
    nodes,
    categories: (categories || []) as any,
  })

  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return new Response(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="ndsc-activity-${sessionId.slice(0, 8)}-${date}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
