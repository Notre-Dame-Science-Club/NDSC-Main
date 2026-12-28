import 'server-only'
import { supabaseAdmin } from '@/lib/supabase'

const key = (id: string) => 'film_poster_' + id

// Store one override per video in the existing settings table. The fallback
// for a missing image or unavailable setting is always YouTube's own still.
export async function withCovers(items: any[]) {
  if (!items.length) return []
  const { data } = await supabaseAdmin.from('homepage_settings')
    .select('key,value').in('key', items.map(item => key(item.id)))
  const urls = new Map((data || []).map(row => [row.key, row.value]))
  return items.map(item => ({ ...item, thumbnail_url: urls.get(key(item.id)) || '' }))
}

export async function setCover(id: string, url: string) {
  const db = supabaseAdmin.from('homepage_settings')
  if (!url) return db.delete().eq('key', key(id))
  return db.upsert({key:key(id),value:url,updated_at:new Date().toISOString()}, {onConflict:'key'})
}
