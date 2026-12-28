import { supabaseAdmin } from '@/lib/supabase'
import { normalizeUploadUrl } from '@/lib/uploadUrl'
import { requireAdmin } from '@/lib/api/admin-auth'

// Stream a single published PDF with byte ranges. Never accept a caller-supplied remote URL.
export async function GET(req:Request) {
  const args=new URL(req.url).searchParams
  const file=args.get('file'), id=args.get('id')
  const missing=()=>new Response(null,{status:404})
  let source:string
  if(file && /^[a-f0-9-]{36}\.pdf$/.test(file)) {
    const {data} = await supabaseAdmin.from('publications').select('id')
      .eq('pdf_url','/api/publications/file?file='+file).eq('is_published',true).limit(1)
    if (!data?.length && await requireAdmin()) return missing()
    const signed=await supabaseAdmin.storage.from('publication-files').createSignedUrl(file,120)
    if(!signed.data?.signedUrl) return missing()
    source=signed.data.signedUrl
  } else if(id && /^[a-f0-9-]{1,64}$/i.test(id)) {
    const {data}=await supabaseAdmin.from('publications').select('pdf_url').eq('id',id).eq('is_published',true).maybeSingle()
    source=normalizeUploadUrl(data?.pdf_url)
    if(!/^https:\/\/uploads\.ndscbd\.net\/[\w./%-]+\.pdf(?:\?[^#]*)?$/i.test(source)) return missing()
  } else return missing()

  const range=req.headers.get('range')
  const upstream=await fetch(source,{redirect:'error',cache:'no-store',signal:req.signal,
    headers:{'accept-encoding':'identity',...(range && /^bytes=\d+-\d*$/.test(range)?{range}:{})}
  }).catch(()=>null)
  if(!upstream?.ok) return new Response(null,{status:upstream?.status===416?416:502})
  const headers=new Headers({'Content-Type':'application/pdf','Cache-Control':'private, no-store','Content-Disposition':'inline; filename="ndsc.pdf"'})
  for(const key of ['content-length','content-range','accept-ranges']) {
    const value=upstream.headers.get(key)
    if(value && !upstream.headers.has('content-encoding')) headers.set(key,value)
  }
  return new Response(upstream.body,{status:upstream.status,headers})
}
