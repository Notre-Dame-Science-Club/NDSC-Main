'use client'
import { useEffect, useState, useCallback, useMemo } from 'react'
import { flowModeOf } from '@/lib/entryMode'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react'
import FormRunner, { type FormRunnerOwner } from '@/components/public/FormRunner'
import type { FormGraph, FormNode } from '@/lib/formGraph'

// Public registration page for the unified form-graph system. Resolves
// the form graph by owner (activity session or olympiad) and mounts the
// FormRunner. The page also persists the in-flight registration id to
// localStorage so a refresh doesn't lose progress.
//
// We also stash the current node id in the URL (`?node=<id>`) so the
// user can bookmark a deep-link back to wherever they were.
//
// Once a registration actually finishes, we used to WIPE these keys —
// which meant nothing on this device remembered the person had already
// registered, and they could reopen this same URL and fill out the whole
// form again from scratch. Now we write a durable "done" marker (both a
// cookie and localStorage, so it survives whichever one a browser/privacy
// mode happens to clear) and check it before ever loading the form.

const regIdKey = (kind: string, id: string) => `ndsc_form_reg_${kind}_${id}`
const curNodeKey = (kind: string, id: string) => `ndsc_form_node_${kind}_${id}`
const doneKey = (kind: string, id: string) => `ndsc_form_done_${kind}_${id}`

function setCookie(name: string, value: string, days: number) {
  try {
    const maxAge = days * 24 * 60 * 60
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`
  } catch { /* ignore — cookies may be blocked */ }
}
function getCookie(name: string): string | null {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
    return match ? decodeURIComponent(match[1]) : null
  } catch { return null }
}

export default function PublicRegisterPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const ownerKind = (params?.ownerKind as string) || ''
  const ownerId = (params?.ownerId as string) || ''
  // Set by the "Register for another segment →" links (RegistrationCTA.tsx,
  // activities/[slug]/dashboard/page.tsx) — a deliberate second registration
  // for this event, not an accidental resubmit. The "already registered"
  // marker below is keyed per-event, not per-segment, so without this flag
  // it would stop every second-segment registration with a warning screen
  // that has nothing to do with what actually happened (a different segment,
  // not a duplicate of the same one).
  const isNewSegment = searchParams.get('newSegment') === '1'

  const [graph, setGraph] = useState<FormGraph | null>(null)
  const [nodes, setNodes] = useState<FormNode[]>([])
  const [owner, setOwner] = useState<FormRunnerOwner | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [registrationId, setRegistrationId] = useState<string | null>(null)
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null)
  const [eventSlug, setEventSlug] = useState<string | undefined>(undefined)
  const [alreadyDone, setAlreadyDone] = useState<{ registrationId: string } | null>(null)
  const [proceedAnyway, setProceedAnyway] = useState(false)

  // Root-node-only flag (see FormNodeBehavior.disable_multi_segment_enroll
  // in lib/formGraph.ts) — when on, this activity doesn't want segments
  // treated as independent registration slots, so the "isNewSegment"
  // bypass above shouldn't apply here either.
  const disableMultiSegmentEnroll = useMemo(
    () => !!nodes.find(n => n.parent_id === null)?.behavior?.disable_multi_segment_enroll,
    [nodes]
  )

  // Submission-mode forms (root flow_mode, lib/entryMode.ts) are meant to be filled in over and
  // over, so the "you already registered from this device" stop screen never applies to them.
  const submissionMode = useMemo(
    () => flowModeOf(nodes.find(n => n.parent_id === null)?.behavior) === 'submission',
    [nodes]
  )

  // The isNewSegment bypass (above) runs before we know whether this
  // graph disables multi-segment enrollment — nodes haven't loaded yet
  // at that point. Once they have, if it turns out segments are locked
  // down, re-apply the durable "done" marker we skipped the first time.
  useEffect(() => {
    if (!isNewSegment || !disableMultiSegmentEnroll || alreadyDone) return
    const existingDoneId = getCookie(doneKey(ownerKind, ownerId)) || (() => {
      try { return localStorage.getItem(doneKey(ownerKind, ownerId)) } catch { return null }
    })()
    if (existingDoneId) setAlreadyDone({ registrationId: existingDoneId })
  }, [isNewSegment, disableMultiSegmentEnroll, alreadyDone, ownerKind, ownerId])

  // Load the graph.
  useEffect(() => {
    if (!ownerKind || !ownerId) return
    let cancelled = false
    setLoading(true)
    setError('')

    // Check for a durable "already completed this" marker before doing
    // anything else — cookie first, localStorage as a fallback. Skipped
    // entirely for a deliberate new-segment registration (see isNewSegment
    // above) — that marker only ever means "you finished this event's form
    // once before", which is expected and fine when registering for
    // another segment, not something to warn about.
    const existingDoneId = isNewSegment ? null : (getCookie(doneKey(ownerKind, ownerId)) || (() => {
      try { return localStorage.getItem(doneKey(ownerKind, ownerId)) } catch { return null }
    })())
    if (existingDoneId) setAlreadyDone({ registrationId: existingDoneId })

    fetch(`/api/public/form-graph?owner_kind=${ownerKind}&owner_id=${ownerId}`)
      .then(r => r.json().then(j => ({ ok: r.ok, status: r.status, j })))
      .then(({ ok, status, j }) => {
        if (cancelled) return
        if (!ok) {
          // If the olympiad is linked to an activity, redirect to the activity registration
          if (status === 404 && j.code === 'linked_to_activity' && j.session_slug && j.category_id) {
            router.replace(`/register/activity/${j.session_slug}?category=${j.category_id}`)
            return
          }
          throw new Error(j.error || 'Failed to load form.')
        }
        setGraph(j.graph)
        setNodes(j.nodes || [])
        setOwner(j.owner || null)
        // Resume from localStorage if present.
        try {
          const rid = localStorage.getItem(regIdKey(ownerKind, ownerId))
          if (rid) setRegistrationId(rid)
          const cnid = localStorage.getItem(curNodeKey(ownerKind, ownerId))
          if (cnid) setCurrentNodeId(cnid)
        } catch { /* ignore — localStorage may be unavailable */ }
      })
      .catch((e: any) => !cancelled && setError(e.message || 'Failed to load form.'))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [ownerKind, ownerId, isNewSegment])

  // Resolve the activity's slug (for a working "open my dashboard" link
  // in the duplicate-registration warning) — only relevant for activities.
  useEffect(() => {
    if (ownerKind !== 'activity' || !ownerId) return
    let cancelled = false
    fetch(`/api/activity-sessions-public?id=${ownerId}`)
      .then(r => r.json())
      .then(d => { if (!cancelled && d?.slug) setEventSlug(d.slug) })
      .catch(() => { /* non-critical */ })
    return () => { cancelled = true }
  }, [ownerKind, ownerId])

  // Persist registration / current-node id whenever they change so a
  // page refresh resumes cleanly.
  useEffect(() => {
    if (!ownerKind || !ownerId) return
    try {
      if (registrationId) localStorage.setItem(regIdKey(ownerKind, ownerId), registrationId)
      if (currentNodeId) localStorage.setItem(curNodeKey(ownerKind, ownerId), currentNodeId)
    } catch { /* ignore */ }
  }, [registrationId, currentNodeId, ownerKind, ownerId])

  const handleDone = useCallback((result: { registration_id: string; is_olympiad: boolean }) => {
    // Clear the in-flight resume keys — the registration is final — but
    // write a durable "done" marker so this browser remembers it finished
    // and won't offer to start a brand new one for the same event.
    try {
      localStorage.removeItem(regIdKey(ownerKind, ownerId))
      localStorage.removeItem(curNodeKey(ownerKind, ownerId))
      localStorage.setItem(doneKey(ownerKind, ownerId), result.registration_id)
      // Mirror into the legacy key the activity page's "you're registered"
      // strip already reads, so it shows up there too without extra work.
      if (ownerKind === 'activity') localStorage.setItem(`ndsc_reg_${ownerId}`, result.registration_id)
    } catch { /* ignore */ }
    setCookie(doneKey(ownerKind, ownerId), result.registration_id, 365)
  }, [ownerKind, ownerId])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="flex items-center gap-2" style={{ color: 'var(--muted)' }}>
          <Loader2 size={18} className="animate-spin" /> Loading form…
        </div>
      </div>
    )
  }
  if (error) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="max-w-md w-full">
          <Link href="/" className="text-xs flex items-center gap-1 mb-3" style={{ color: 'var(--muted)' }}>
            <ArrowLeft size={12} /> Home
          </Link>
          <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <AlertTriangle size={28} className="mx-auto mb-2" style={{ color: 'var(--danger-soft)' }} />
            <p className="font-semibold" style={{ color: 'var(--white)' }}>{error}</p>
            <p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>If you think this is a mistake, contact the organizer.</p>
          </div>
        </div>
      </div>
    )
  }

  // Already registered on this device, per the durable marker — show a
  // stop screen instead of the form, with a small escape hatch in case
  // they deliberately need to submit a second one (e.g. a different team).
  if (alreadyDone && !proceedAnyway && !submissionMode) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="max-w-md w-full">
          <Link href="/" className="text-xs flex items-center gap-1 mb-3" style={{ color: 'var(--muted)' }}>
            <ArrowLeft size={12} /> Home
          </Link>
          <div className="rounded-xl p-6 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <CheckCircle2 size={28} className="mx-auto mb-2" style={{ color: 'var(--cat-teal)' }} />
            <p className="font-semibold" style={{ color: 'var(--white)' }}>You've already registered from this device.</p>
            <p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>
              We remembered this so you don't accidentally submit twice.
            </p>
            {eventSlug && (
              <Link href={`/activities/${eventSlug}/dashboard?reg=${alreadyDone.registrationId}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold mt-4"
                style={{ background: 'var(--cat-teal)', color: '#000' }}>
                Open my dashboard
              </Link>
            )}
            <p className="text-xs mt-4" style={{ color: 'var(--muted)' }}>
              {disableMultiSegmentEnroll
                ? <>Need to submit a different registration anyway?{' '}</>
                : <>Registering for a different segment of this event, or need to submit a different registration anyway?{' '}</>}
              <button type="button" onClick={() => setProceedAnyway(true)}
                className="underline font-semibold" style={{ color: 'var(--muted)' }}>
                Continue anyway
              </button>
            </p>
          </div>
        </div>
      </div>
    )
  }
  if (!graph) return null

  const sessionId = ownerKind === 'activity' ? ownerId : undefined

  // Accent color: pull from the graph's default appearance, fall back to
  // the owner-kind's default. Olympiad gets violet (--accent2) so the
  // registration pages read as a different sector from activity
  // registration, which is blue. Admins can override via the graph's
  // default_appearance.bg_theme.
  const themeFromGraph = (graph.settings?.default_appearance as any)?.bg_theme as string | undefined
  const accent = (themeFromGraph && themeFromGraph !== 'default' && themeFromGraph !== 'navy')
    ? themeFromGraph
    : (ownerKind === 'olympiad' ? 'var(--accent2)' : 'var(--blue)')

  return (
    <div className="min-h-screen py-6 px-4" style={{ background: 'var(--bg)' }}>
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="text-xs flex items-center gap-1 mb-4" style={{ color: 'var(--muted)' }}>
          <ArrowLeft size={12} /> Home
        </Link>
        <FormRunner
          graph={graph}
          nodes={nodes}
          initialRegistrationId={registrationId}
          initialCurrentNodeId={currentNodeId || undefined}
          accent={accent}
          sessionId={sessionId}
          eventSlug={eventSlug}
          owner={owner}
          onDone={handleDone}
        />
      </div>
    </div>
  )
}
