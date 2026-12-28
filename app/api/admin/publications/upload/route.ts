import { supabaseAdmin } from '@/lib/supabase'
import { requireAdmin } from '@/lib/api/admin-auth'
import { apiError, apiOk } from '@/lib/api/response'

const bucket = 'publication-files'
const limit = 50 * 1024 * 1024

export async function POST(req: Request) {
  const unauthorized = await requireAdmin()
  if (unauthorized) return unauthorized
  const body = await req.json().catch(()=>null)
  if (!Number.isSafeInteger(body?.size) || body.size <= 0 || body.size > limit) return apiError('Choose a PDF up to 50 MB.',400)
  const storage = supabaseAdmin.storage
  let {data:info} = await storage.getBucket(bucket)
  if (!info) {
    await storage.createBucket(bucket, {public:false, allowedMimeTypes:['application/pdf'], fileSizeLimit:limit})
    info = (await storage.getBucket(bucket)).data
  }
  if (!info || info.public) return apiError('Private publication storage is unavailable. Check Supabase Storage.',503)
  const path = crypto.randomUUID()+'.pdf'
  const {data,error} = await storage.from(bucket).createSignedUploadUrl(path)
  if(error || !data) return apiError('Unable to start a secure upload.',503)
  return apiOk({bucket, path, token:data.token})
}
