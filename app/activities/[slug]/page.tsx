import "../programme.css";
import { supabaseAdmin } from '@/lib/supabase'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import PdfViewer from './PdfViewer'
import RegistrationCTA from './RegistrationCTA'
import { flowModeOf, type FlowMode } from '@/lib/entryMode'
import { normalizeUploadUrl, normalizeUploadUrls } from '@/lib/uploadUrl'
import { CalendarDays, MapPin, FileText, Download, Images } from 'lucide-react'
import { ActivityIcon } from '@/lib/activityIcons'

export const dynamic = 'force-dynamic'

function getYoutubeId(url: string) {
  if (!url) return null
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)
  return m ? m[1] : null
}

function renderMarkdown(text: string) {
  if (!text) return ''
  // Escape HTML first (same order as NDSCBot's parseMarkdown), so admin- or
  // user-supplied text can't inject markup; the replacements below then add
  // only the tags we intend.
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/^## (.+)$/gm, '<h2 style="font-size:1.25rem;font-weight:700;margin:1.5rem 0 0.5rem;color:var(--white)">$1</h2>')
    .replace(/^### (.+)$/gm, '<h3 style="font-size:1rem;font-weight:700;margin:1.25rem 0 0.5rem;color:var(--white)">$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--white)">$1</strong>')
    .replace(/^- (.+)$/gm, '<li style="margin-left:1.5rem;list-style:disc;color:#a0b4c8">$1</li>')
    .replace(/\n\n/g, '</p><p style="margin:0.75rem 0;color:#a0b4c8;line-height:1.7">')
}

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const { data: session } = await supabaseAdmin
    .from('activity_sessions')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (!session) notFound()

  session.cover_image_url = normalizeUploadUrl(session.cover_image_url)
  session.pdf_url = normalizeUploadUrl(session.pdf_url)
  session.gallery_urls = normalizeUploadUrls(session.gallery_urls)

  let typeName = 'Activities'
  let typeSlug = ''
  let typeIcon = 'microscope'

  if (session.activity_type_id) {
    const { data: typeData } = await supabaseAdmin
      .from('activity_types')
      .select('name, slug, icon')
      .eq('id', session.activity_type_id)
      .single()
    if (typeData) { typeName = typeData.name; typeSlug = typeData.slug; typeIcon = typeData.icon || 'microscope' }
  }

  let versionLabel = ''
  if (session.activity_version_id) {
    const { data: verData } = await supabaseAdmin
      .from('activity_versions')
      .select('version_number, version_label')
      .eq('id', session.activity_version_id)
      .single()
    if (verData) versionLabel = verData.version_label || `v${verData.version_number}`
  }

  const ytId = getYoutubeId(session.youtube_url)

  const recording = ytId && (
    <div className="rounded-2xl overflow-hidden mb-8 border" style={{ borderColor: 'var(--border)' }}>
      <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0 }}>
        <iframe loading="lazy" src={`https://www.youtube.com/embed/${ytId}`} title={session.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }} />
      </div>
    </div>
  )

  const { data: updates } = await supabaseAdmin
    .from('activity_updates')
    .select('id, title, body, link_url, created_at')
    .eq('activity_session_id', session.id)
    .order('created_at', { ascending: false })
    .limit(10)

  // The canonical registration system going forward is the Form Builder
  // graph (form_graphs/form_nodes), the same one olympiads already use via
  // /register/olympiad/<id>. A graph only counts as "usable" once it has a
  // root node — an empty graph (just created, nothing added yet) shouldn't
  // make the Register button appear.
  const { data: graphRow } = await supabaseAdmin
    .from('form_graphs')
    .select('id, root_node_id')
    .eq('owner_kind', 'activity')
    .eq('owner_id', session.id)
    .maybeSingle()
  const hasFormGraph = !!graphRow?.root_node_id

  // Root-node-only "disable multiple segment enroll" flag (see
  // FormNodeBehavior in lib/formGraph.ts) — tells RegistrationCTA to stop
  // offering "Register for another segment" once someone's already
  // registered, for events where the organizer wants one registration
  // per person, period.
  let disableMultiSegmentEnroll = false
  let flowMode: FlowMode = 'registration'
  if (graphRow?.root_node_id) {
    const { data: rootNode } = await supabaseAdmin
      .from('form_nodes')
      .select('behavior')
      .eq('id', graphRow.root_node_id)
      .maybeSingle()
    disableMultiSegmentEnroll = !!(rootNode as any)?.behavior?.disable_multi_segment_enroll
    flowMode = flowModeOf((rootNode as any)?.behavior)   // 'submission' → "Submit" wording (lib/entryMode.ts)
  }

  return (
    <div className="session-detail min-h-screen" style={{ paddingTop: '72px', background: 'var(--bg)' }}>

      <div className="max-w-4xl mx-auto px-4 pt-8 pb-4">
        <Link href={typeSlug ? `/activities?tab=${typeSlug}` : '/activities'}
          className="inline-flex items-center gap-2 text-sm transition-colors hover:text-white"
          style={{ color: 'var(--muted)' }}>
          ← Back to {typeName}
        </Link>
      </div>

      <div className="max-w-4xl mx-auto px-4 pb-20">

        {!session.cover_image_url && recording}

        {session.cover_image_url && (
          <div className="rounded-2xl overflow-hidden mb-8 border" style={{ borderColor: 'var(--border)' }}>
            <img src={session.cover_image_url} alt={session.title}
              style={session.image_display_mode === 'native'
                ? { width: '100%', height: 'auto', objectFit: 'contain' }
                : { width: '100%', maxHeight: '75svh', objectFit: 'contain' }} />
          </div>
        )}

        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <span className="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
            style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)', border: '1px solid rgba(var(--blue-rgb), 0.3)' }}>
            <ActivityIcon icon={typeIcon} size={12} /> {typeName}
          </span>
          {versionLabel && (
            <span className="px-3 py-1 rounded-full text-xs font-bold"
              style={{ background: 'rgba(var(--blue-rgb), 0.06)', color: '#6a9fbf', border: '1px solid rgba(var(--blue-rgb), 0.15)' }}>
              {versionLabel}
            </span>
          )}
          {session.reg_status && (
            <span className="px-3 py-1 rounded-full text-xs font-bold"
              style={{ background: 'rgba(255, 176, 32, 0.1)', color: '#ffb020', border: '1px solid rgba(255, 176, 32, 0.3)' }}>
              {session.reg_status}
            </span>
          )}
          {session.reg_deadline && (
            <span className="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
              style={{ background: 'rgba(var(--blue-rgb), 0.06)', color: '#6a9fbf', border: '1px solid rgba(var(--blue-rgb), 0.15)' }}>
              <CalendarDays size={12} /> Deadline: {new Date(session.reg_deadline).toLocaleString('en-BD', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' })}
            </span>
          )}
        </div>

        <h1 className="nd-activity-title text-3xl md:text-4xl font-black mb-5"
          style={{ fontFamily: 'inherit', color: 'var(--white)' }}>
          {session.title}
        </h1>

        <div className="flex flex-wrap gap-4 text-sm mb-6" style={{ color: 'var(--muted)' }}>
          {session.event_dates && session.event_dates.length > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} /> {session.event_dates.map((d: string) =>
                new Date(d).toLocaleDateString('en-BD', { month: 'short', day: 'numeric', timeZone: 'Asia/Dhaka' })
              ).join(' · ')}
              {session.event_dates.length > 1 && ` (${session.event_dates.length}-day event)`}
            </span>
          ) : session.session_date && (
            <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} /> {new Date(session.session_date).toLocaleDateString('en-BD', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Dhaka'
            })}</span>
          )}
          {session.location && <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {session.location}</span>}
        </div>

        {/* Registration CTA — the Form Builder graph is now the canonical
            registration system for activities, the same one olympiads use
            via /register/olympiad/<id>. RegistrationCTA checks real
            registration status (server-side for logged-in members, device
            marker as a fallback for anonymous visitors) instead of always
            offering "Register Now" regardless of whether they already are. */}
        {session.is_upcoming && session.registration_enabled && hasFormGraph && (
          <RegistrationCTA sessionId={session.id} slug={session.slug} registrationNote={session.registration_note} disableMultiSegmentEnroll={disableMultiSegmentEnroll} mode={flowMode} />
        )}

        {/* Registration is turned on but nobody's built the form graph yet
            (Admin → Activities → this event → Form Builder tab) — show a
            calm placeholder instead of a Register button with nowhere to
            go, rather than falling back to the old category system. */}
        {session.is_upcoming && session.registration_enabled && !hasFormGraph && (
          <div className="rounded-2xl border p-6 mb-8"
            style={{ background: 'var(--surface-deep)', borderColor: 'var(--border)' }}>
            <p className="font-bold text-base mb-1" style={{ color: 'var(--white)' }}>Registration form is being finalized</p>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Check back shortly — this event's sign-up form isn't ready yet.</p>
          </div>
        )}

        {session.description && (
          <div className="rounded-2xl border p-8 mb-8"
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
            <p style={{ color: '#a0b4c8', lineHeight: 1.8 }}
              dangerouslySetInnerHTML={{ __html: renderMarkdown(session.description) }} />
          </div>
        )}

        {session.cover_image_url && recording}

        {updates && updates.length > 0 && (
          <div className="rounded-2xl border p-6 mb-8"
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
            <h2 className="text-lg font-bold mb-4" style={{ fontFamily: 'inherit', color: 'var(--white)' }}>
              Updates
            </h2>
            <div className="flex flex-col gap-4">
              {updates.map((u: any) => (
                <div key={u.id} className="pb-4 border-b last:border-0 last:pb-0" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-baseline justify-between gap-3 mb-1">
                    <p className="font-bold text-sm" style={{ color: 'var(--white)' }}>{u.title}</p>
                    <span className="text-xs whitespace-nowrap" style={{ color: 'var(--muted)' }}>
                      {new Date(u.created_at).toLocaleDateString('en-BD', { month: 'short', day: 'numeric', timeZone: 'Asia/Dhaka' })}
                    </span>
                  </div>
                  {u.body && <p className="text-sm" style={{ color: '#a0b4c8' }}>{u.body}</p>}
                  {u.link_url && (
                    <a href={u.link_url} target="_blank" rel="noopener noreferrer"
                      className="text-xs underline mt-1 inline-block" style={{ color: 'var(--blue)' }}>
                      Learn more →
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {session.pdf_url && (
          <div className="rounded-2xl border overflow-hidden mb-8"
            style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <span className="font-bold text-sm flex items-center gap-2"
                style={{ fontFamily: 'inherit', color: 'var(--blue)' }}>
                <FileText size={15} /> Session Notes / PDF
              </span>
              <a href={session.pdf_url} target="_blank" rel="noopener noreferrer"
                className="text-xs px-3 py-1 rounded font-bold inline-flex items-center gap-1.5"
                style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                <Download size={12} /> Download
              </a>
            </div>
            <PdfViewer url={session.pdf_url} />
          </div>
        )}

        {session.gallery_urls && session.gallery_urls.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-5 flex items-center gap-2"
              style={{ fontFamily: 'inherit', color: 'var(--white)' }}>
              <Images size={18} /> Gallery
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {session.gallery_urls.map((url: string, i: number) => (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                  className="group overflow-hidden rounded-xl block">
                  <img src={url} alt={`Photo ${i + 1}`}
                    className="w-full object-contain transition-opacity duration-300 group-hover:opacity-90"
                    style={{ height: '200px' }} />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
