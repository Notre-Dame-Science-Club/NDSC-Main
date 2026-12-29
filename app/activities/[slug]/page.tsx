import { readCoverMode } from "@/lib/activityCover";
import "../programme.css";
import "./story.css";
import { supabaseAdmin } from '@/lib/supabase'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import SessionGallery from './SessionGallery'
import PdfViewer from './PdfViewer'
import RegistrationCTA from './RegistrationCTA'
import { flowModeOf, type FlowMode } from '@/lib/entryMode'
import { normalizeUploadUrl, normalizeUploadUrls } from '@/lib/uploadUrl'
import { CalendarDays, MapPin, FileText, Download, ArrowLeft, ArrowDown, ArrowUpRight, Images, Play, Plus, ArrowUp } from 'lucide-react'
import { ActivityIcon } from '@/lib/activityIcons'

export const dynamic = 'force-dynamic'

function videoSource(raw?: string) {
  if (!raw) return null
  try {
    const url = new URL(raw.trim())
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null
    const host = url.hostname.toLowerCase().replace(/^(?:www|m|music)\./, '')
    if (['facebook.com', 'fb.watch'].includes(host)) {
      url.protocol = 'https:'
      return { facebook: url.href }
    }
    if (!['youtu.be', 'youtube.com', 'youtube-nocookie.com'].includes(host)) return null
    const parts = url.pathname.split('/').filter(Boolean)
    const id = host === 'youtu.be' ? parts[0] : parts[0] === 'watch' ? url.searchParams.get('v')
      : ['shorts','live','embed'].includes(parts[0]) ? parts[1] : null
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? { youtube: id } : null
  } catch {
    return null
  }
}

// A festival's edition year can differ from the year it was held.
function eventDays(dates: string[]) {
  const days = Array.from(new Set(dates.map(d => Date.parse(d)).filter(Number.isFinite))).sort((a,b) => a-b)
  const fmt = new Intl.DateTimeFormat('en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'Asia/Dhaka' })
  if (days.length < 2) return days.length ? fmt.format(days[0]) : ''
  if (days.every((day,i) => !i || day - days[i-1] === 86400000)) {
    return fmt.formatRange(days[0], days[days.length - 1])
  }
  const year = (t: number) => new Date(t).toLocaleDateString('en-GB', {year: 'numeric', timeZone:'Asia/Dhaka'})
  if (year(days[0]) !== year(days[days.length-1])) return days.map(t => fmt.format(t)).join(' · ')
  const short = new Intl.DateTimeFormat('en-GB', { day:'numeric', month:'short', timeZone:'Asia/Dhaka' })
  return days.map(t => short.format(t)).join(' · ') + ' ' + year(days[0])
}

function renderMarkdown(text: string) {
  if (!text) return ''
  const lines = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').split(/\r?\n/)
  const blocks: string[] = []
  let inList = false
  for (const line of lines) {
    if (line.startsWith('- ')) {
      if (!inList) blocks.push('<ul>')
      inList = true
      blocks.push('<li>' + line.slice(2) + '</li>')
      continue
    }
    if (inList) blocks.push('</ul>')
    inList = false
    if (line.startsWith('### ')) blocks.push('<h3>' + line.slice(4) + '</h3>')
    else if (line.startsWith('## ')) blocks.push('<h2>' + line.slice(3) + '</h2>')
    else if (line.trim()) blocks.push('<p>' + line + '</p>')
  }
  if (inList) blocks.push('</ul>')
  return blocks.join('')
}

// The publicly displayed excerpt never replaces the admin's full text.
function introduction(text: string) {
  const plain = text.replace(/^\s*#{1,3}\s+/gm, '').replace(/\*\*/g, '').trim()
  if (plain.length <= 245 && plain.split('\n').length <= 4) return ''
  const excerpt = plain.replace(/^[*#\s]+/, '').replace(/\s+/g, ' ').slice(0, 190)
  const sentence = [...excerpt.matchAll(/[.!?।](?=\s|$)/gu)].pop()?.index
  if (sentence && sentence >= 74) return excerpt.slice(0, sentence + 1)
  return excerpt.replace(/\s+\S*$/, '').trimEnd() + '…'
}

function StoryTitle({ title }: { title: string }) {
  const match = title.match(/^(.+?)\s+((?:[^\s]+\s+)?[^\s]+)$/u)
  if (!match || title.length < 16) return <>{title}</>
  return <>{match[1]} <em>{match[2]}</em></>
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

  const video = videoSource(session.youtube_url)
  const ytId = video?.youtube

  const teaser = introduction(session.description || '')
  const count = session.gallery_urls.length
  const recording = ytId && (
    <div id="recording" className="nd-recording rounded-2xl overflow-hidden mb-8 border" style={{ borderColor: 'var(--border)' }}>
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
    <div className="session-detail nd-story" id="activity-start">
      <section className="nd-story-top">
        <div className="nd-story-inner">
          <div className="story-route">
          <Link className="nd-return" href={typeSlug ? '/activities?tab=' + typeSlug : '/activities'}>
            <ArrowLeft size={17} /> Back to {typeName}
          </Link>
          <span>Notre Dame Science Club</span>
          </div>
          <div className="nd-story-lead" data-poster={!!session.cover_image_url}>
            <div className="nd-story-copy">
              <div className="nd-story-labels">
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

              <h1 className="nd-activity-title" data-long={session.title.length > 68}>
                <StoryTitle title={session.title} />
              </h1>

              <div className="nd-story-facts">
                {session.event_dates && session.event_dates.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={14} /> {eventDays(session.event_dates)}
                  </span>
                ) : session.session_date && (
                  <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} /> {new Date(session.session_date).toLocaleDateString('en-BD', {
                    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Dhaka'
                  })}</span>
                )}
                {session.location && <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {session.location}</span>}
              </div>

              <div className="nd-story-actions">
                {count > 0 && <a href="#photographs"><Images size={18} /> Gallery <span>{count}</span></a>}
                {ytId && <a href="#recording"><Play size={16} /> Watch video</a>}
                {video?.facebook && <a href={video.facebook} target="_blank" rel="noopener noreferrer"><Play size={16} /> Watch on Facebook <ArrowUpRight size={14}/></a>}
                {session.pdf_url && <a href="#documents"><FileText size={16} /> Read PDF</a>}
                {!count && !video && !session.pdf_url && session.description && <a href="#overview"><ArrowDown size={17} /> Overview</a>}
              </div>
            </div>
            {session.cover_image_url && (
              <figure className="nd-story-art" data-native={readCoverMode(session.image_display_mode).detail === 'native'}>
                <div className="nd-art-rings" aria-hidden="true"><i/><i/><i/></div>
                <a href={session.cover_image_url} target="_blank" rel="noreferrer" aria-label="View full-size artwork">
                  <img src={session.cover_image_url} alt={session.title} fetchPriority="high" />
                  <span><ArrowUpRight size={19} /></span>
                </a>
              </figure>
            )}
          </div>
        </div>
      </section>
      <div className="nd-story-body">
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
          <section className="nd-brief" id="overview" aria-labelledby="overview-title">
            <h2 id="overview-title">Overview</h2>
            <div>
              {teaser ? (
                <details className="nd-more">
                  <summary>
                    <span className="nd-teaser">{teaser}</span>
                    <span className="nd-read"><span>Read full story</span><span>Show less</span><Plus size={16}/></span>
                  </summary>
                  <article className="nd-story-prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(session.description) }} />
                </details>
              ) : <article className="nd-story-prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(session.description) }} />}
            </div>
          </section>
        )}

        {session.gallery_urls.length > 0 && (
          <SessionGallery title={session.title} urls={session.gallery_urls} />
        )}

        {recording}

        {updates && updates.length > 0 && (
          <div className="nd-story-updates rounded-2xl border p-6 mb-8"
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
                  {u.body && <p className="text-sm" style={{ color: 'var(--muted)' }}>{u.body}</p>}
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
          <div id="documents" className="rounded-2xl border overflow-hidden mb-8"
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

        <div className="nd-story-end">
          <Link href={typeSlug ? '/activities?tab=' + typeSlug : '/activities'}><ArrowLeft size={17}/> More {typeName}</Link>
          <a href="#activity-start">Back to top <ArrowUp size={16}/></a>
        </div>
      </div>
    </div>
  )
}
