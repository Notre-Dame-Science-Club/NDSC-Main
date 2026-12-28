import { withCovers, setCover } from '@/lib/mediaCovers'
import { supabaseAdmin } from '@/lib/supabase'
import { NextRequest } from 'next/server'
import { apiError, apiOk } from '@/lib/api/response'
import { requireAdmin } from '@/lib/api/admin-auth'

export async function GET() {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const { data, error } = await supabaseAdmin
    .from('science_media')
    .select('*')
    .order('display_order', { ascending: true })
  if (error) return apiError(error, 400)
  return apiOk(await withCovers(data || []))
}

async function save(req: NextRequest, update: boolean) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const body = await req.json()
  const { id, thumbnail_url, title, youtube_url, display_order, is_active } = body
  if (thumbnail_url && (typeof thumbnail_url !== "string" || !/^https:\/\//i.test(thumbnail_url))) {
    return apiError("Invalid thumbnail URL", 400)
  }
  const row = { title, youtube_url, display_order, is_active }
  const table = supabaseAdmin.from('science_media')
  const query = update ? table.update(row).eq('id',id) : table.insert([row])
  const {data,error} = await query.select().single()
  if (error) return apiError(error,400)
  if (thumbnail_url !== undefined && (update || thumbnail_url)) {
    const result = await setCover(data.id,thumbnail_url)
    if (result.error) return apiOk({...data, coverFailed:true})
  }
  return apiOk(data)
}
export async function POST(req: NextRequest) { return save(req,false) }
export async function PUT(req: NextRequest) { return save(req,true) }

export async function DELETE(req: NextRequest) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const { id } = await req.json()
  const { error } = await supabaseAdmin.from('science_media').delete().eq('id', id)
  if (error) return apiError(error, 400)
  await setCover(id, '')
  return apiOk({ success: true })
}
