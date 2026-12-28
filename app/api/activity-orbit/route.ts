import { supabaseAdmin } from '@/lib/supabase'
import { normalizeUploadUrl, normalizeUploadUrls } from '@/lib/uploadUrl'
import { apiOk } from '@/lib/api/response'

type Kind = { name: string; slug: string }
type Entry = {
  title: string
  gallery_urls: string[] | null
  cover_image_url: string | null
  activity_types: Kind | Kind[] | null
}

// Interleave recent galleries so a single multi-day festival cannot fill the globe.
function recentPhotos(rows: Entry[]) {
  const photos: { photo: string; title: string }[] = []
  const seen = new Set<string>()
  const galleries = []
  for (const row of rows) {
    const kind = Array.isArray(row.activity_types) ? row.activity_types[0] : row.activity_types
    if (!kind || /scientificposts?|steminsights?/.test((kind.name + kind.slug).toLowerCase().replace(/[^a-z]/g, ''))) continue
    const poster = normalizeUploadUrl(row.cover_image_url)
    const urls = normalizeUploadUrls(row.gallery_urls).filter(url => url && url !== poster)
    if (urls.length) galleries.push({ title: row.title, urls })
    if (galleries.length === 7) break
  }
  for (let pos = 0; photos.length < 20 && galleries.some(g => g.urls.length > pos); pos++) {
    for (const { title, urls } of galleries) {
      const photo = urls[pos]
      if (!photo || seen.has(photo)) continue
      seen.add(photo)
      photos.push({ photo, title })
      if (photos.length === 20) break
    }
  }
  return photos
}

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('activity_sessions')
    .select('title, cover_image_url, gallery_urls, activity_types(name,slug)')
    .eq('is_published', true)
    .not('gallery_urls', 'is', null)
    .order('session_date', { ascending: false, nullsFirst: false })
    .order('id')
  if (error) return apiOk([], { status: 503 })
  const response = apiOk(recentPhotos(data || []))
  response.headers.set('Cache-Control', 'public, max-age=30, s-maxage=90, stale-while-revalidate=120')
  return response
}
