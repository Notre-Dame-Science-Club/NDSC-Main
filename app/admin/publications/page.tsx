'use client'
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { Pencil, Plus, Upload, Loader2, X, FileText, CheckCircle2, BookOpen } from 'lucide-react'
import { uploadAdminFile } from '@/lib/adminUpload'
import { supabase } from '@/lib/supabase'
import { type CategoryOption, DEFAULT_CATEGORIES, orderCategories, editionFile } from '@/lib/publicationOrder'

type Publication = PublicationForm & {id:string}

type PublicationForm = {
  title: string
  description: string
  category: string
  published_year: number
  cover_image_url: string
  pdf_url: string
  flipbook_url: string
  is_published: boolean
}

const createEmptyForm = (defaultCategory: string): PublicationForm => ({
  title: '',
  description: '',
  category: defaultCategory,
  published_year: new Date().getFullYear(),
  cover_image_url: '',
  pdf_url: '',
  flipbook_url: '',
  is_published: true,
})

const slugifyCategory = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')

export default function AdminPublicationsPage() {
  const [items, setItems] = useState<Publication[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>(DEFAULT_CATEGORIES)
  const [newCategory, setNewCategory] = useState('')
  const [form, setForm] = useState<PublicationForm>(createEmptyForm(DEFAULT_CATEGORIES[0].value))
  const [editing, setEditing] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [msg, setMsg] = useState('')
  const [msgOk, setMsgOk] = useState(true)
  const coverRef = useRef<HTMLInputElement>(null)
  const pdfRef = useRef<HTMLInputElement>(null)

  const [savingOrder,setSavingOrder] = useState(false)
  const [ready,setReady] = useState(false)
  const load = async () => {
    setReady(false)
    try {
      const responses = await Promise.all(['/api/admin/publications?admin=1','/api/admin/publications/categories']
        .map(path=>fetch(path,{cache:'no-store'})))
      if (responses.some(res=>!res.ok)) throw Error()
      const [data, saved] = await Promise.all(responses.map(res=>res.json()))
      if (!Array.isArray(data) || !Array.isArray(saved)) throw Error()
      setItems(data)
      setCategories(orderCategories(saved,data))
      setReady(true)
    } catch {
      setMsg('Failed to reload publications. Refresh to try again.')
      setMsgOk(false)
    }
  }
  useEffect(()=>{ void load() },[])

  const persistCategories = async (next: CategoryOption[]) => {
    if (!ready || savingOrder) return false
    setSavingOrder(true)
    try {
      const res = await fetch('/api/admin/publications/categories', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: next.map((c,rank)=>({...c,rank})) })
      })
      if(!res.ok) throw Error()
      setCategories((await res.json()).categories)
      setMsg('Publication order saved')
      setMsgOk(true)
      return true
    } catch {
      setMsg('Could not save the order. Please try again.')
      setMsgOk(false)
      return false
    } finally { setSavingOrder(false) }
  }

  const move = (index:number, rank:number) => {
    const next=[...categories]
    next.splice(rank,0,...next.splice(index,1))
    void persistCategories(next)
  }

  useEffect(() => {
    if (categories.length && !categories.some((cat) => cat.value === form.category)) {
      setForm((prev) => ({ ...prev, category: categories[0].value }))
    }
  }, [categories, form.category])

  const upload = async (e:ChangeEvent<HTMLInputElement>,kind:'cover'|'pdf') => {
    const file=e.target.files?.[0]
    e.target.value=''
    if(!file || uploading) return
    setUploading(kind)
    setUploadProgress(0)
    setMsg('')
    try {
      let url:string
      if(kind==='pdf' && !(await file.slice(0,1024).text()).includes('%PDF-')) throw Error('Choose a valid PDF.')
      if(kind==='pdf' && file.size>4000000) {
        const res=await fetch('/api/admin/publications/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({size:file.size})})
        const ticket=await res.json()
        if(!res.ok) throw Error(ticket.error || 'Could not start PDF upload')
        setUploadProgress(10)
        const {error}=await supabase.storage.from(ticket.bucket).uploadToSignedUrl(ticket.path,ticket.token,file,{contentType:'application/pdf'})
        if(error) throw error
        url='/api/publications/file?file='+ticket.path
      } else {
        url=await uploadAdminFile(file,kind==='cover'?'activity-covers':'activity-pdfs',setUploadProgress)
      }
      setForm(f=>({...f,[kind==='cover'?'cover_image_url':'pdf_url']:url}))
      setMsg('File attached. Save the edition to apply it.')
      setMsgOk(true)
    } catch(err) {
      setMsg(err instanceof Error ? err.message : 'Upload failed. Please try again.')
      setMsgOk(false)
    } finally {setUploading(null);setUploadProgress(0)}
  }

  const addCategory = async () => {
    const raw = newCategory.trim()
    if (!raw) {
      setMsg('Category name required')
      setMsgOk(false)
      return
    }

    const value = slugifyCategory(raw)
    if (!value) {
      setMsg('Category name is invalid')
      setMsgOk(false)
      return
    }

    const exists = categories.some((cat) => cat.value === value)
    if (exists) {
      setForm((prev) => ({ ...prev, category: value }))
      setNewCategory('')
      setMsg('Category already exists')
      setMsgOk(true)
      return
    }

    const next = [...categories, { value, label: raw }]
    if(!await persistCategories(next)) return
    setForm((prev) => ({ ...prev, category: value }))
    setNewCategory('')
    setMsg(`Added category: ${raw}`)
    setMsgOk(true)
  }

  const removeCategory = async (value: string) => {
    if (!confirm('Remove this category from the list?')) return
    const next = categories.filter((cat) => cat.value !== value)
    if(next.length && !items.some(i=>i.category===value)) await persistCategories(next)
  }

  const save = async () => {
    if (!form.title) return (setMsg('Title required'), setMsgOk(false))
    setLoading(true)
    setMsg('')
    const method = editing ? 'PUT' : 'POST'
    const body = editing ? { ...form, id: editing } : form
    const res = await fetch('/api/admin/publications', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setLoading(false)
    if (res.ok) {
      setMsg('Saved successfully')
      setMsgOk(true)
      setForm(createEmptyForm(categories[0]?.value || DEFAULT_CATEGORIES[0].value))
      setEditing(null)
      load()
    } else {
      const d = await res.json()
      setMsg(d.error)
      setMsgOk(false)
    }
  }

  const del = async (id: string) => {
    if (!confirm('Delete?')) return
    await fetch('/api/admin/publications', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    load()
  }

  const edit = (item: Publication) => {
    setEditing(item.id)
    setForm({
      title: item.title || '',
      description: item.description || '',
      category: item.category || categories[0]?.value || DEFAULT_CATEGORIES[0].value,
      published_year: item.published_year || new Date().getFullYear(),
      cover_image_url: item.cover_image_url || '',
      pdf_url: editionFile(item),
      flipbook_url: item.flipbook_url || '',
      is_published: item.is_published,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const inp = 'w-full rounded-lg px-3 py-2.5 text-sm outline-none'
  const s = { background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', color: 'var(--white)' }
  const lbl = 'block text-xs mb-1.5 font-medium uppercase tracking-wider'

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6"
        style={{ fontFamily: 'inherit', color: 'var(--blue)' }}>
        Publications
      </h1>

      {/* Form */}
      <div className="rounded-xl border p-6 mb-8"
        style={{ background: 'var(--bg2)', borderColor: 'var(--border)' }}>
        <h2 className="font-bold mb-5 text-sm uppercase tracking-wider"
          style={{ color: 'var(--blue)' }}>
          <span className="inline-flex items-center gap-2">
            {editing ? <Pencil size={14} /> : <Plus size={14} />}
            {editing ? 'Edit Publication' : 'Add Publication'}
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <div className="md:col-span-2">
            <label className={lbl} style={{ color: 'var(--muted)' }}>Title *</label>
            <input className={inp} style={s}
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="Publication title" />
          </div>

          <div>
            <label className={lbl} style={{ color: 'var(--muted)' }}>Category</label>
            <select className={inp} style={s}
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}>
              {categories.map(c => (
                <option key={c.value} value={c.value} style={{ background: 'var(--bg2)' }}>
                  {c.label}
                </option>
              ))}
            </select>
            <div className="mt-2 flex gap-2">
              <input
                className={inp}
                style={{ ...s, paddingTop: '0.65rem', paddingBottom: '0.65rem' }}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category name"
              />
              <button
                type="button"
                disabled={!ready || savingOrder} onClick={addCategory}
                className="px-3 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap"
                style={{ background: 'rgba(var(--blue-rgb), 0.12)', color: 'var(--blue)' }}>
                Add
              </button>
            </div>
            <fieldset disabled={!ready || savingOrder || loading} className="mt-5">
              <legend className="text-xs font-bold mb-2">Publication order · {savingOrder?'Saving…':'Saves automatically'}</legend>
              {categories.map((c,index)=>{
                const inUse=items.some(item=>item.category===c.value)
                return <div key={c.value} className="flex items-center gap-3 border-b py-2 text-sm" style={{borderColor:'var(--border)'}}>
                  <select className="rounded-lg px-2 py-1 font-bold" style={{background:'var(--bg2)',color:'var(--blue)'}}
                    aria-label={'Position of '+c.label} value={index} onChange={e=>move(index,Number(e.target.value))}>
                    {categories.map((_,i)=><option value={i} key={i}>{i+1}</option>)}
                  </select>
                  <span className="flex-1">{c.label}</span>
                  <button type="button" aria-label={'Remove '+c.label} onClick={()=>removeCategory(c.value)}
                    disabled={inUse || categories.length<2} title={inUse?'Move this category’s editions before removing it':'Remove category'}
                    className="disabled:opacity-25 p-1"><X size={16}/></button>
                </div>
              })}
            </fieldset>
          </div>

          <div>
            <label className={lbl} style={{ color: 'var(--muted)' }}>Published Year</label>
            <input type="number" className={inp} style={s}
              value={form.published_year}
              onChange={e => setForm({ ...form, published_year: parseInt(e.target.value) })} />
          </div>

          <div className="md:col-span-2">
            <label className={lbl} style={{ color: 'var(--muted)' }}>Flip-book URL (optional)</label>
            <input className={inp} style={s}
              value={form.flipbook_url}
              onChange={e => setForm({ ...form, flipbook_url: e.target.value })}
              placeholder="https://heyzine.com/flip-book/xxxx.html" />
            <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
              এই issue এর নিজের flip-book link. খালি রাখলে uploaded PDF টাই viewer এ দেখাবে।
            </p>
          </div>

          <div className="md:col-span-2">
            <label className={lbl} style={{ color: 'var(--muted)' }}>Description</label>
            <textarea className={inp} style={{ ...s, height: '80px', resize: 'vertical' }}
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Short description..." />
          </div>

          {/* Cover Image */}
          <div>
            <label className={lbl} style={{ color: 'var(--muted)' }}>Cover Image</label>
            <button disabled={!!uploading} onClick={() => coverRef.current?.click()}
              className="w-full py-2.5 rounded-lg text-sm border-dashed border-2 mb-2"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
              <span className="inline-flex items-center gap-2">
                {uploading === 'cover' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading === 'cover' ? 'Uploading...' : 'Upload Cover'}
              </span>
            </button>
            {uploading === 'cover' && (
  <div className="mt-2">
    <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--muted)' }}>
      <span>Uploading...</span>
      <span>{uploadProgress}%</span>
    </div>
    <div className="w-full rounded-full overflow-hidden" style={{ height: 4, background: 'var(--border)' }}>
      <div className="h-full rounded-full transition-all duration-200"
        style={{ width: `${uploadProgress}%`, background: 'var(--blue)' }} />
    </div>
  </div>
)}
            <input ref={coverRef} type="file" accept="image/*" className="hidden"
              onChange={e=>upload(e,"cover")} />
            {form.cover_image_url && (
              <div className="relative w-32">
                <img src={form.cover_image_url} alt="cover"
                  className="w-32 h-44 object-contain rounded-lg" />
                <button onClick={() => setForm({ ...form, cover_image_url: '' })}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full text-xs flex items-center justify-center"
                  style={{ background: 'rgba(var(--danger-rgb), 0.8)', color: 'white' }}><X size={12} /></button>
              </div>
            )}
          </div>

          {/* PDF Upload */}
          <div>
            <label className={lbl} style={{ color: 'var(--muted)' }}>PDF file · up to 50 MB</label>
            <button disabled={!!uploading} onClick={() => pdfRef.current?.click()}
              className="w-full py-2.5 rounded-lg text-sm border-dashed border-2 mb-2"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
              <span className="inline-flex items-center gap-2">
                {uploading === 'pdf' ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                {uploading === 'pdf' ? 'Uploading...' : 'Upload PDF'}
              </span>
            </button>
            {uploading === 'pdf' && (
  <div className="mt-2 mb-2">
    <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--muted)' }}>
      <span>Uploading PDF...</span>
      <span>{uploadProgress}%</span>
    </div>
    <div className="w-full rounded-full overflow-hidden" style={{ height: 4, background: 'var(--border)' }}>
      <div className="h-full rounded-full transition-all duration-200"
        style={{ width: `${uploadProgress}%`, background: 'var(--blue)' }} />
    </div>
  </div>
)}
            <input ref={pdfRef} type="file" accept=".pdf" className="hidden"
              onChange={e=>upload(e,"pdf")} />
            {form.pdf_url && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: 'rgba(var(--blue-rgb), 0.05)', border: '1px solid var(--border)' }}>
                <FileText size={14} />
                <span className="text-xs flex-1 truncate" style={{ color: 'var(--blue)' }}>{form.pdf_url.startsWith('/ndsc-wall-calendar-')?'2027 calendar · 8 pages':'PDF attached'}</span>
                <CheckCircle2 size={14} style={{ color: 'var(--blue)' }} />
                <button onClick={() => setForm({ ...form, pdf_url: '' })}
                  className="text-xs" style={{ color: 'var(--danger)' }}>Remove</button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="pub" checked={form.is_published}
              onChange={e => setForm({ ...form, is_published: e.target.checked })} />
            <label htmlFor="pub" className="text-sm" style={{ color: 'var(--muted)' }}>
              Published (website এ দেখাবে)
            </label>
          </div>
        </div>

        {msg && (
          <p className="mt-4 text-sm font-medium"
            style={{ color: msgOk ? 'var(--success)' : 'var(--danger-soft)' }}>{msg}</p>
        )}

        <div className="flex gap-3 mt-5">
          <button onClick={save} disabled={loading || !!uploading || savingOrder || !ready}
            className="px-6 py-2.5 rounded-lg text-sm font-bold text-black"
            style={{ background: 'var(--blue)', opacity: loading ? 0.6 : 1 }}>
            <span className="inline-flex items-center gap-2">
              {!loading && (editing ? <CheckCircle2 size={14} /> : <Plus size={14} />)}
              {loading ? 'Saving...' : editing ? 'Update' : 'Add Publication'}
            </span>
          </button>
          {editing && (
            <button onClick={() => { setEditing(null); setForm(createEmptyForm(categories[0]?.value || DEFAULT_CATEGORIES[0].value)) }}
              className="px-6 py-2.5 rounded-lg text-sm font-bold"
              style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--muted)' }}>
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map(item => (
          <div key={item.id} className="rounded-xl border overflow-hidden"
            style={{ background: 'var(--bg2)', borderColor: 'var(--border)' }}>
            <div className="relative" style={{ height: 200 }}>
              {item.cover_image_url ? (
                <img src={item.cover_image_url} alt={item.title}
                  className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"
                  style={{ background: 'var(--surface-alt)' }}>
                  <BookOpen size={36} className="opacity-30" />
                </div>
              )}
              <div className="absolute top-2 left-2 px-2 py-1 rounded text-xs font-bold"
                style={{ background: 'rgba(var(--blue-rgb), 0.15)', color: 'var(--blue)', border: '1px solid rgba(var(--blue-rgb), 0.3)' }}>
                {item.category}
              </div>
              {editionFile(item) && (
                <div className="absolute top-2 right-2 px-2 py-1 rounded text-xs font-bold flex items-center gap-1"
                  style={{ background: 'rgba(var(--blue-rgb), 0.8)', color: '#000' }}>
                  PDF <CheckCircle2 size={12} />
                </div>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-bold text-sm mb-1" style={{ color: 'var(--white)' }}>{item.title}</h3>
              <p className="text-xs mb-3" style={{ color: 'var(--muted)' }}>{item.published_year}</p>
              <div className="flex gap-2">
                <button onClick={() => edit(item)}
                  className="flex-1 py-1.5 rounded text-xs font-bold"
                  style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                  Edit
                </button>
                <button onClick={() => del(item.id)}
                  className="flex-1 py-1.5 rounded text-xs font-bold"
                  style={{ background: 'rgba(var(--danger-rgb), 0.1)', color: 'var(--danger)' }}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-3 text-center py-12" style={{ color: 'var(--muted)' }}>
            No publications yet. Add one above!
          </div>
        )}
      </div>
    </div>
  )
}
