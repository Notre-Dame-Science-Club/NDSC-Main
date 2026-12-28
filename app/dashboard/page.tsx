'use client'
import { useEffect, useState, type CSSProperties } from 'react'
import { supabase } from '@/lib/supabase'
import { segmentAuthHeaders } from '@/lib/clientAuthHeaders'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { MessageCircle, Award, Plus, Upload, X, Home, CalendarDays, BookOpen, Trophy, User, Megaphone, Ticket, Link2, CheckCircle, FileText, CalendarCheck, CreditCard, ClipboardList, ArrowRight, IdCard, Clock, Zap, Sparkles, PenLine, ExternalLink, MessageSquare } from 'lucide-react'
import SurveyForm from '@/components/SurveyForm'
import AnnotationViewer from '@/components/olympiad/AnnotationViewer'
import { isNDCName } from '@/lib/college'
import { Orrery } from '@/components/auth/AccountFrame'
import './portal.css'
import DashboardNotices from '@/components/dashboard/DashboardNotices'
import ContactPanel from '@/components/dashboard/ContactPanel'
import CollegeRollField from '@/components/dashboard/CollegeRollField'
import BatchCommunity from '@/components/dashboard/BatchCommunity'

type Tab = 'profile' | 'tasks' | 'history' | 'activities' | 'chat' | 'surveys' | 'publications' | 'contact' | 'control'
type Achievement = { id: string; title: string; description?: string; image_url?: string; status: 'pending' | 'approved'; created_at: string }
type ActiveSurvey = {
  id: string; title: string; description?: string; cover_image_url?: string
  show_notification: boolean; notification_title?: string; notification_message?: string; question_count: number
}

const GLASS: CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255,255,255,0.045), rgba(255,255,255,0.015))',
  border: '1px solid var(--border)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
}

export default function DashboardPage() {
  const router = useRouter()
  const [member, setMember] = useState<any>(null)
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [activities, setActivities] = useState<any[]>([])
  const [myRegistrations, setMyRegistrations] = useState<any[]>([])
  const [regsLoading, setRegsLoading] = useState(false)
  const [publications, setPublications] = useState<any[]>([])
  const [olympiads, setOlympiads] = useState<any[]>([])
  const [messengerLink, setMessengerLink] = useState('')
  const [shoutPosts, setShoutPosts] = useState<{ id: string; full_name: string; message: string; created_at: string }[]>([])
  const [shoutMessage, setShoutMessage] = useState('')
  const [shoutPosting, setShoutPosting] = useState(false)
  const [shoutError, setShoutError] = useState('')
  const [tab, setTab] = useState<Tab>('profile')
  const [surveys, setSurveys] = useState<ActiveSurvey[]>([])
  const [surveysLoading, setSurveysLoading] = useState(false)
  const [openSurveyId, setOpenSurveyId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [authChecked, setAuthChecked] = useState(false)
  const [tasks, setTasks] = useState<any>({ completed: [], going: [], passed: [] })
  const [tasksLoading, setTasksLoading] = useState(false)
  const [historyData, setHistoryData] = useState<any>({ olympiadSubmissions: [], paymentHistory: [] })
  const [historyLoading, setHistoryLoading] = useState(false)
  // Which submission's marked-up answer sheet the participant is currently viewing —
  // only ever opened for a submission whose olympiad has annotations_published = true
  // (the organizer's choice; see /organizer's "Show to participants" toggles).
  const [viewingAnnotatedSubmission, setViewingAnnotatedSubmission] = useState<any>(null)

  useEffect(() => {
    const load = async () => {
      // Auth check
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (!user || userError) {
        router.replace('/login')
        return
      }
      setAuthChecked(true)

      // Load member profile
      const { data: m, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()
      if(!m && !profileError && user.app_metadata?.provider==='google'){
        router.replace('/register/complete')
        return
      }

      // Previously this signed out and blocked anyone with is_verified
      // === false, since a slip was mandatory at registration and
      // "unverified" only meant "admin hasn't clicked approve yet". Now
      // that the slip is optional at sign-up (people from other colleges
      // or schools can register too, and NDC students may not have
      // collected/submitted their slip yet), unverified is a normal,
      // expected state — those members still need dashboard access so
      // they can submit a slip via the Membership card below. Full
      // sign-out is no longer appropriate here.
      setMember(m || { email: user.email, full_name: user.email })

      // Load member's event registrations
      if (m?.id) {
        setRegsLoading(true)
        segmentAuthHeaders()
          .then(h => fetch('/api/member-activity-registrations', { headers: h }))
          .then(r => r.json())
          .then(d => setMyRegistrations(d.registrations || []))
          .catch(() => {})
          .finally(() => setRegsLoading(false))
      }

      // Load public content (these should work without RLS issues)
      const [{ data: a }, allActivities, { data: pub }, settingsRes] = await Promise.all([
        supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(5),
        // NOTE: this previously queried a table literally named `activities`
        // with a `date` column — that table doesn't exist (it's dead/legacy
        // code from before the Type→Version→Session activity system was
        // built); the real table is `activity_sessions`. This means the
        // dashboard's Activities tab was never actually showing real data.
        // Fixed by using the same public route the real /activities page
        // itself relies on.
        fetch('/api/activity-sessions-public').then(r => r.json()).catch(() => []),
        supabase.from('publications').select('*').eq('is_published', true).order('created_at', { ascending: false }),
        fetch('/api/admin/homepage-settings').catch(() => null),
      ])

      setAnnouncements(a || [])
      setActivities(Array.isArray(allActivities) ? allActivities : [])
      setPublications(pub || [])

      // Load olympiads using the proper API endpoint that respects activity linking
      // (excludes olympiads linked to activities via v1/v2 systems)
      fetch('/api/olympiad?listing=1')
        .then(r => r.json())
        .then(rows => setOlympiads(Array.isArray(rows) ? rows : []))
        .catch(() => setOlympiads([]))

      if (settingsRes && settingsRes.ok) {
        const settings = await settingsRes.json()
        setMessengerLink(settings.messenger_group_link || '')
      }
      setLoading(false)
      loadSurveys()

      // Only load member-specific data if verified
      if (m?.id && m?.is_verified === true) {
        loadShoutbox()
        loadTasks(m.id)
        loadHistory(m.id)
      }
    }
    load()
  }, [])

  const loadSurveys = async () => {
    setSurveysLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/survey-active', {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      })
      if (res.ok) setSurveys(await res.json() || [])
    } catch { /* non-critical */ }
    setSurveysLoading(false)
  }

  const loadTasks = async (memberId: string) => {
    setTasksLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/member-tasks', {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      })
      if (res.ok) {
        const data = await res.json()
        setTasks(data.categorized || { completed: [], going: [], passed: [] })
      }
    } catch { /* non-critical */ }
    setTasksLoading(false)
  }

  const loadHistory = async (memberId: string) => {
    setHistoryLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/member-history', {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      })
      if (res.ok) {
        const data = await res.json()
        setHistoryData({
          olympiadSubmissions: data.olympiadSubmissions || [],
          paymentHistory: data.paymentHistory || []
        })
      }
    } catch { /* non-critical */ }
    setHistoryLoading(false)
  }

  const markTaskComplete = async (assignmentId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/member-tasks', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ assignment_id: assignmentId, status: 'completed' }),
      })
      if (res.ok && member?.id) {
        loadTasks(member.id)
      }
    } catch { /* error ignored */ }
  }

  const loadShoutbox = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return
    try {
      const res = await fetch('/api/member-shoutbox', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      if (res.ok) { const data = await res.json(); setShoutPosts(data.posts || []) }
    } catch { /* feed is non-critical, fail silently */ }
  }

  const postShout = async () => {
    if (!shoutMessage.trim()) return
    setShoutPosting(true)
    setShoutError('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Your session has expired. Please log in again.')
      const res = await fetch('/api/member-shoutbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ message: shoutMessage.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not post. Please try again.')
      setShoutPosts(prev => [data.post, ...prev])
      setShoutMessage('')
    } catch (e: any) {
      setShoutError(e.message || 'Something went wrong.')
    } finally {
      setShoutPosting(false)
    }
  }

  const logout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  // Achievement form state
  const [showAchievementForm, setShowAchievementForm] = useState(false)
  const [achTitle, setAchTitle] = useState('')
  const [achDesc, setAchDesc] = useState('')
  const [achImage, setAchImage] = useState<File | null>(null)
  const [achSubmitting, setAchSubmitting] = useState(false)
  const [achError, setAchError] = useState('')

  // Club membership application state
  const [showClubMembershipModal, setShowClubMembershipModal] = useState(false)
  const [clubAppForm, setClubAppForm] = useState({ college_roll: '', batch: '', department: '' })
  const [clubAppSlipFile, setClubAppSlipFile] = useState<File | null>(null)
  const [clubAppSubmitting, setClubAppSubmitting] = useState(false)
  const [clubAppError, setClubAppError] = useState('')

  const uploadMembershipSlipFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', 'membership-slips')
      const xhr = new XMLHttpRequest()
      xhr.addEventListener('load', () => {
        try {
          const data = JSON.parse(xhr.responseText)
          if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url)
          else reject(new Error(data.error || 'Upload failed'))
        } catch { reject(new Error('Upload failed. Please try again.')) }
      })
      xhr.addEventListener('error', () => reject(new Error('Network error during upload.')))
      xhr.open('POST', '/api/member-upload')
      xhr.send(fd)
    })
  }

  // Helper to check if institution is NDC
  const isNDCStudent = (m: any) => isNDCName(m?.institution)

  const submitClubMembership = async () => {
    if (!clubAppForm.college_roll.trim() || clubAppForm.college_roll.trim().length !== 8) {
      setClubAppError('Please enter a valid 8-digit College Roll.')
      return
    }
    if (!clubAppForm.batch.trim()) { setClubAppError('Please enter your Batch.'); return }
    if (!clubAppForm.department.trim()) { setClubAppError('Please select your Department.'); return }
    if (!clubAppSlipFile) { setClubAppError('Please upload your payment slip photo.'); return }

    setClubAppSubmitting(true)
    setClubAppError('')
    try {
      const payment_slip_url = await uploadMembershipSlipFile(clubAppSlipFile)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Your session has expired. Please log in again.')

      const res = await fetch('/api/member/apply-membership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          college_roll: clubAppForm.college_roll.trim(),
          batch: clubAppForm.batch.trim(),
          department: clubAppForm.department.trim(),
          payment_slip_url,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not submit your application.')

      setMember((prev: any) => ({ ...prev, membership_status: 'pending', college_roll: clubAppForm.college_roll.trim(), batch: clubAppForm.batch.trim(), department: clubAppForm.department.trim(), payment_slip_url }))
      setClubAppForm({ college_roll: '', batch: '', department: '' })
      setClubAppSlipFile(null)
      setShowClubMembershipModal(false)
      alert('Application submitted successfully! An admin will review it soon.')
    } catch (e: any) {
      setClubAppError(e.message || 'Something went wrong.')
    } finally {
      setClubAppSubmitting(false)
    }
  }

  // Profile self-edit state
  const [editingProfile, setEditingProfile] = useState(false)
  const [editingRoll, setEditingRoll] = useState(false)
  const [profileForm, setProfileForm] = useState<any>({})
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')

  const saveProfile = async () => {
    if (!profileForm.full_name?.trim()) { setProfileError('Name cannot be empty.'); return }
    setProfileSaving(true)
    setProfileError('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Your session has expired. Please log in again.')
      const res = await fetch('/api/member-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(profileForm),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save changes.')
      setMember((prev: any) => ({ ...prev, ...profileForm }))
      setEditingProfile(false)
    } catch (e: any) {
      setProfileError(e.message || 'Something went wrong.')
    } finally {
      setProfileSaving(false)
    }
  }

  const uploadAchievementImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', 'achievements')
      const xhr = new XMLHttpRequest()
      xhr.addEventListener('load', () => {
        try {
          const data = JSON.parse(xhr.responseText)
          if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url)
          else reject(new Error(data.error || 'Upload failed'))
        } catch { reject(new Error('Upload failed. Please try again.')) }
      })
      xhr.addEventListener('error', () => reject(new Error('Network error during upload.')))
      xhr.open('POST', '/api/member-upload')
      xhr.send(fd)
    })
  }

  const submitAchievement = async () => {
    if (!achTitle.trim()) { setAchError('Please enter a title.'); return }
    setAchSubmitting(true)
    setAchError('')
    try {
      let image_url: string | undefined
      if (achImage) image_url = await uploadAchievementImage(achImage)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Your session has expired. Please log in again.')
      const res = await fetch('/api/member-achievements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ title: achTitle.trim(), description: achDesc.trim() || undefined, image_url }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save achievement.')
      setMember((prev: any) => ({ ...prev, achievements: data.achievements }))
      setAchTitle(''); setAchDesc(''); setAchImage(null); setShowAchievementForm(false)
    } catch (e: any) {
      setAchError(e.message || 'Something went wrong.')
    } finally {
      setAchSubmitting(false)
    }
  }

  // Build tabs based on member verification status
  const tabs: { key: Tab; label: string; icon: typeof Home }[] = [
    { key: 'profile', label: 'Profile', icon: User },
  ]

  // Only verified members (who submitted slip and got approved) see these tabs
  const isVerified = member?.is_verified === true

  if (isVerified) {
    tabs.push(
      { key: 'tasks', label: 'Tasks', icon: CheckCircle },
      { key: 'history', label: 'History', icon: Clock },
      { key: 'chat', label: 'Chat & Community', icon: MessageCircle },
    )
  }

  // Public tabs available to everyone (verified or not)
  tabs.push(
    { key: 'activities', label: 'Activities & Events', icon: CalendarDays },
    { key: 'surveys', label: 'Surveys', icon: ClipboardList },
    { key: 'publications', label: 'Publications', icon: BookOpen },
    { key: 'contact', label: 'Contact Us', icon: MessageSquare },
  )

  // Control Room only for verified executives
  if (isVerified && member?.stage === 'executive') {
    tabs.push({ key: 'control', label: 'Control Room', icon: Award })
  }

  if (!authChecked || loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="text-center">
        <div className="inline-block w-10 h-10 rounded-full border-2 border-t-transparent animate-spin mb-3"
          style={{ borderColor: 'var(--blue)', borderTopColor: 'transparent' }} />
        <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading...</p>
      </div>
    </div>
  )

  return (
    <div className="portal-shell min-h-screen">
      <div className="portal-cover">
        <div className="portal-bound">
          <div className="nd-member-head rounded-2xl p-5 sm:p-6 flex flex-wrap items-center gap-4" style={GLASS}>
            <Orrery/>
            <div className="portal-avatar w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0 overflow-hidden"
              style={{ background: 'linear-gradient(135deg, var(--blue), rgba(var(--blue-rgb), 0.35))', color: '#04121f' }}>
              {member?.avatar_url
                ? <img src={member.avatar_url} alt="" className="w-full h-full object-cover" />
                : String(member?.full_name || member?.email || '?').trim().charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: 'var(--blue)' }}>Notre Dame Science Club &nbsp; / &nbsp; Dashboard</p>
              <h1 className="text-xl sm:text-2xl font-bold truncate mt-0.5 flex items-center gap-2 flex-wrap" style={{ fontFamily: 'inherit', color: 'var(--white)' }}>
                {member?.full_name || member?.email}
                {isVerified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(var(--success-rgb), 0.1)', color: 'var(--success)', border: '1px solid rgba(var(--success-rgb), 0.3)' }}>
                    <IdCard size={10} /> Member
                  </span>
                )}
              </h1>
              <p className="text-xs mt-1 truncate" style={{ color: 'var(--muted)' }}>
                {[member?.institution, member?.college_roll && `Roll ${member.college_roll}`].filter(Boolean).join(' · ') || member?.email}
              </p>
            </div>
            <button onClick={logout}
              className="text-sm px-4 py-1.5 rounded-lg transition-colors border"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              onMouseEnter={e => { (e.target as HTMLElement).style.color = 'var(--danger-soft)'; (e.target as HTMLElement).style.borderColor = 'var(--danger-soft)' }}
              onMouseLeave={e => { (e.target as HTMLElement).style.color = 'var(--muted)'; (e.target as HTMLElement).style.borderColor = 'var(--border)' }}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="portal-bound portal-layout">
        <nav aria-label="Dashboard sections" className="portal-nav">
          <div className="portal-label">My account</div>
          <div className="portal-links">
            {tabs.map(t=><button key={t.key} aria-current={tab===t.key?'page':undefined}
              onClick={event=>{
                setTab(t.key)
                event.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'})
                const body=document.getElementById('portal-body')
                if(body && body.getBoundingClientRect().top<82)body.scrollIntoView({block:'start'})
              }}>
              <t.icon size={17} strokeWidth={1.65}/>{t.label}
            </button>)}
          </div>
        </nav>
        <div className="portal-body" id="portal-body">
          <div className="portal-current" key={tab}>
            <h2>{tabs.find(t=>t.key===tab)?.label}</h2>
            <span>{isVerified?'Member':'Website account'}</span>
          </div>
        {/* ── Targeted notices (college / batch) + "add your roll" prompt for NDC students.
             First thing a member sees, on every tab. ── */}
        <DashboardNotices
          member={member}
          onMemberChange={patch => setMember((prev: any) => ({ ...prev, ...patch }))}
        />

        {/* ── Live / starting-soon Olympiads — spotlighted above everything else,
             regardless of which tab is open, since these are time-critical. ── */}
        {(() => {
          const now = Date.now()
          const isLive = (o: any) => o.scheduled_start_at && new Date(o.scheduled_start_at).getTime() <= now &&
            (!o.scheduled_end_at || new Date(o.scheduled_end_at).getTime() > now)
          const live = olympiads.filter(isLive)
          const upcoming = olympiads
            .filter(o => o.scheduled_start_at && new Date(o.scheduled_start_at).getTime() > now)
            .slice(0, 3)
          if (live.length === 0 && upcoming.length === 0) return null
          return (
            <div className="space-y-2 mb-5">
              {live.map(o => (
                <a key={o.id} href={`/register/olympiad/${o.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl p-4 border"
                  style={{ background: 'rgba(var(--success-rgb), 0.08)', borderColor: 'rgba(var(--success-rgb), 0.35)' }}>
                  <div className="min-w-0">
                    <p className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--success)' }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--success)' }} /> LIVE NOW
                    </p>
                    <p className="text-sm font-semibold truncate mt-0.5" style={{ color: 'var(--white)' }}>{o.name}</p>
                  </div>
                  <ExternalLink size={14} style={{ color: 'var(--success)', flexShrink: 0 }} />
                </a>
              ))}
              {upcoming.map(o => (
                <a key={o.id} href={`/register/olympiad/${o.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl p-4 border"
                  style={{ background: 'rgba(var(--blue-rgb), 0.06)', borderColor: 'rgba(var(--blue-rgb), 0.25)' }}>
                  <div className="min-w-0">
                    <p className="text-xs font-bold" style={{ color: 'var(--blue)' }}>UPCOMING OLYMPIAD</p>
                    <p className="text-sm font-semibold truncate mt-0.5" style={{ color: 'var(--white)' }}>{o.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                      {new Date(o.scheduled_start_at).toLocaleString('en-BD', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <ExternalLink size={14} style={{ color: 'var(--blue)', flexShrink: 0 }} />
                </a>
              ))}
            </div>
          )
        })()}

        {/* PROFILE */}
        {tab === 'profile' && (
          <div className="space-y-4">
            {/* Batch 28 only (NDC, roll 128xxxxx) — gated again on the server */}
            <BatchCommunity roll={member?.college_roll} institution={member?.institution} />

            {/* Primary Details */}
            <div className="rounded-xl p-6" style={GLASS}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
                  <User size={15} /> Primary Details
                </h3>
                {!editingProfile && (
                  <button onClick={() => { setEditingProfile(true); setProfileForm({ full_name: member?.full_name || '', institution: member?.institution || '', education_level: member?.education_level || '', email: member?.email || '', phone: member?.phone || '' }) }}
                    className="text-xs px-3 py-1.5 rounded-lg flex-shrink-0" style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                    Edit
                  </button>
                )}
              </div>

              {editingProfile ? (
                <div className="space-y-2 mb-4">
                  <input value={profileForm.full_name} onChange={e => setProfileForm((p: any) => ({ ...p, full_name: e.target.value }))}
                    placeholder="Full name" className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />
                  <input value={profileForm.institution} onChange={e => setProfileForm((p: any) => ({ ...p, institution: e.target.value }))}
                    placeholder="Institution" className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />
                  <input value={profileForm.education_level} onChange={e => setProfileForm((p: any) => ({ ...p, education_level: e.target.value }))}
                    placeholder="Education Level (e.g., HSC, SSC)" className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />
                  <input value={profileForm.phone} onChange={e => setProfileForm((p: any) => ({ ...p, phone: e.target.value }))}
                    placeholder="Phone" className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />
                  {profileError && <p className="text-xs" style={{ color: 'var(--danger-soft)' }}>{profileError}</p>}
                  <div className="flex gap-2 pt-1">
                    <button onClick={saveProfile} disabled={profileSaving}
                      className="flex-1 py-2 rounded-lg text-sm font-bold text-black disabled:opacity-50" style={{ background: 'var(--blue)' }}>
                      {profileSaving ? 'Saving...' : 'Save'}
                    </button>
                    <button onClick={() => { setEditingProfile(false); setProfileError('') }} className="px-4 py-2 rounded-lg text-sm" style={{ color: 'var(--muted)' }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-0">
                  {[
                    { label: 'Full Name', value: member?.full_name },
                    { label: 'Institution', value: member?.institution },
                    { label: 'Education Level', value: member?.education_level },
                    { label: 'Email', value: member?.email },
                    { label: 'Phone', value: member?.phone },
                  ].map(row => (
                    <div key={row.label} className="flex justify-between items-center py-3"
                      style={{ borderBottom: '1px solid var(--border)' }}>
                      <span className="text-sm" style={{ color: 'var(--muted)' }}>{row.label}</span>
                      <span className="text-sm font-medium" style={{ color: 'var(--white)' }}>{row.value || '—'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Secondary Details */}
            <div className="rounded-xl p-6" style={GLASS}>
              <h3 className="font-semibold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
                <User size={15} /> Secondary Details
              </h3>
              <div className="space-y-0">
                {/* College roll. For Notre Dame College students it is their unique identity, so the
                    row is gently highlighted (and flagged when still missing). Everyone else sees
                    it as ordinary optional info. */}
                {(() => {
                  const ndc = isNDCStudent(member)
                  const roll = String(member?.college_roll || '').trim()
                  return (
                    <div className="py-3 px-3 rounded-lg"
                      style={ndc
                        ? { background: 'rgba(var(--blue-rgb), 0.06)', boxShadow: 'inset 3px 0 0 var(--blue)', marginBottom: 4 }
                        : { borderBottom: '1px solid var(--border)', padding: '12px 0' }}>
                      <div className="flex justify-between items-center gap-3">
                        <span className="text-sm flex items-center gap-2" style={{ color: ndc ? 'var(--white)' : 'var(--muted)' }}>
                          College Roll
                          {ndc && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                              style={{ background: 'rgba(var(--blue-rgb), 0.15)', color: 'var(--blue)' }}>
                              Your unique ID
                            </span>
                          )}
                        </span>
                        {!editingRoll && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold tracking-wide"
                              style={{
                                fontVariantNumeric: 'tabular-nums',
                                color: roll ? (ndc ? 'var(--blue)' : 'var(--white)') : (ndc ? 'var(--warning)' : 'var(--muted)'),
                              }}>
                              {roll || (ndc ? 'Not added yet' : '—')}
                            </span>
                            <button onClick={() => setEditingRoll(true)}
                              className="text-xs px-2.5 py-1 rounded-lg flex-shrink-0"
                              style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                              {roll ? 'Edit' : 'Add'}
                            </button>
                          </div>
                        )}
                      </div>
                      {ndc && !editingRoll && (
                        <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
                          NDSC identifies you by your roll — every Notre Dame College roll is unique.
                        </p>
                      )}
                      {editingRoll && (
                        <div className="mt-2">
                          <CollegeRollField
                            institution={member?.institution}
                            initialValue={roll}
                            autoFocus
                            onCancel={() => setEditingRoll(false)}
                            onSaved={saved => { setMember((prev: any) => ({ ...prev, college_roll: saved })); setEditingRoll(false) }}
                          />
                        </div>
                      )}
                    </div>
                  )
                })()}
                {[
                  { label: 'Gender', value: member?.gender },
                  { label: 'Blood Group', value: member?.blood_group },
                  { label: 'Address', value: member?.address },
                  { label: 'Secondary Phone', value: member?.secondary_phone },
                ].map(row => (
                  <div key={row.label} className="flex justify-between items-center py-3"
                    style={{ borderBottom: '1px solid var(--border)' }}>
                    <span className="text-sm" style={{ color: 'var(--muted)' }}>{row.label}</span>
                    <span className="text-sm font-medium" style={{ color: 'var(--white)' }}>{row.value || '—'}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Club Membership Status Card */}
            <div className="rounded-xl p-6" style={GLASS}>
              <h3 className="font-semibold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
                <IdCard size={15} /> Club Membership Status
              </h3>

              {(member?.membership_status === 'approved' || member?.is_verified) ? (
                <div className="flex items-center gap-3 p-4 rounded-lg" style={{ background: 'rgba(var(--success-rgb), 0.1)', border: '1px solid rgba(var(--success-rgb), 0.3)' }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(var(--success-rgb), 0.15)' }}>
                    <CheckCircle size={18} style={{ color: 'var(--success)' }} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--success)' }}>
                      Verified NDC Club Member
                    </p>
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {member?.ndsc_id && (
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                          ID: {member.ndsc_id}
                        </span>
                      )}
                      {member?.batch && (
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                          Batch: {member.batch}
                        </span>
                      )}
                      {member?.department && (
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                          {member.department}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : member?.membership_status === 'pending' ? (
                <div className="flex items-center gap-3 p-4 rounded-lg" style={{ background: 'rgba(255,165,0,0.1)', border: '1px solid rgba(255,165,0,0.3)' }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(255,165,0,0.15)' }}>
                    <Clock size={18} style={{ color: 'var(--warning)' }} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold" style={{ color: 'var(--warning)' }}>
                      Application Under Review
                    </p>
                    <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                      Your club membership application is being reviewed by an admin.
                    </p>
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {member?.college_roll && (
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--muted)' }}>
                          Roll: {member.college_roll}
                        </span>
                      )}
                      {member?.batch && (
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--muted)' }}>
                          Batch: {member.batch}
                        </span>
                      )}
                      {member?.department && (
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--muted)' }}>
                          {member.department}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : isNDCStudent(member) ? (
                <div>
                  <p className="text-sm mb-3" style={{ color: 'var(--muted)' }}>
                    You are an NDC student. Apply for club membership to access exclusive benefits.
                  </p>
                  <button onClick={() => {
                      // Reuse what's already on the profile so the application can't disagree with it.
                      setClubAppForm(f => ({ ...f, college_roll: f.college_roll || member?.college_roll || '', batch: f.batch || member?.batch || '' }))
                      setShowClubMembershipModal(true)
                    }}
                    className="w-full py-2.5 rounded-lg text-sm font-bold text-black"
                    style={{ background: 'var(--blue)' }}>
                    Become a Club Member
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                  <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>
                    General Registered User
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                    Club membership is available for Notre Dame College students only.
                  </p>
                </div>
              )}
            </div>

            {/* ACHIEVEMENTS */}
            <div className="rounded-xl p-6" style={GLASS}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
                  <Award size={15} /> Achievements
                </h3>
                <button onClick={() => setShowAchievementForm(v => !v)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-semibold"
                  style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)', border: '1px solid rgba(var(--blue-rgb), 0.3)' }}>
                  <Plus size={13} /> Add
                </button>
              </div>

              {showAchievementForm && (
                <div className="rounded-lg p-4 mb-4 space-y-3" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <input value={achTitle} onChange={e => setAchTitle(e.target.value)} placeholder="Title — e.g. 1st Place, National ICT Fair 2025"
                    className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />
                  <textarea rows={2} value={achDesc} onChange={e => setAchDesc(e.target.value)} placeholder="Short description (optional)"
                    className="w-full px-3 py-2 rounded-lg text-sm outline-none border resize-none"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs border cursor-pointer w-fit"
                    style={{ borderColor: 'var(--border)', color: 'var(--blue)' }}>
                    <Upload size={13} />
                    {achImage ? achImage.name : 'Attach a photo (optional)'}
                    <input type="file" accept="image/*" className="hidden" onChange={e => setAchImage(e.target.files?.[0] || null)} />
                  </label>
                  {achError && <p className="text-xs" style={{ color: 'var(--danger-soft)' }}>{achError}</p>}
                  <div className="flex gap-2">
                    <button onClick={submitAchievement} disabled={achSubmitting}
                      className="flex-1 py-2 rounded-lg text-sm font-semibold text-black disabled:opacity-50"
                      style={{ background: 'var(--blue)' }}>
                      {achSubmitting ? 'Saving...' : 'Submit for review'}
                    </button>
                    <button onClick={() => setShowAchievementForm(false)} className="px-3 py-2 rounded-lg text-sm" style={{ color: 'var(--muted)' }}>
                      <X size={15} />
                    </button>
                  </div>
                </div>
              )}

              {(member?.achievements || []).length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  No achievements added yet — share your awards, certificates, or accomplishments.
                </p>
              ) : (
                <div className="space-y-4">
                  {/* Member Life */}
                  {(() => {
                    const memberAchievements = (member.achievements as Achievement[]).filter((a: any) => !a.stage || a.stage === 'member')
                    return memberAchievements.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--blue)' }}>Member Life</h4>
                        <div className="space-y-2">
                          {memberAchievements.map(a => (
                            <div key={a.id} className="flex items-start gap-3 rounded-lg p-3" style={{ background: 'var(--bg)' }}>
                              {a.image_url && <img src={a.image_url} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />}
                              <div className="flex-1">
                                <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>{a.title}</p>
                                {a.description && <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{a.description}</p>}
                              </div>
                              <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                                style={{
                                  background: a.status === 'approved' ? 'rgba(var(--success-rgb), 0.1)' : 'rgba(255,165,0,0.1)',
                                  color: a.status === 'approved' ? 'var(--success)' : 'var(--warning)',
                                }}>
                                {a.status === 'approved' ? 'Approved' : 'Pending'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}

                  {/* Organizer Life */}
                  {(() => {
                    const organizerAchievements = (member.achievements as Achievement[]).filter((a: any) => a.stage === 'organizer')
                    return organizerAchievements.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--accent2)' }}>Organizer Life</h4>
                        <div className="space-y-2">
                          {organizerAchievements.map(a => (
                            <div key={a.id} className="flex items-start gap-3 rounded-lg p-3" style={{ background: 'var(--bg)' }}>
                              {a.image_url && <img src={a.image_url} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />}
                              <div className="flex-1">
                                <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>{a.title}</p>
                                {a.description && <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{a.description}</p>}
                              </div>
                              <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                                style={{
                                  background: a.status === 'approved' ? 'rgba(var(--success-rgb), 0.1)' : 'rgba(255,165,0,0.1)',
                                  color: a.status === 'approved' ? 'var(--success)' : 'var(--warning)',
                                }}>
                                {a.status === 'approved' ? 'Approved' : 'Pending'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}

                  {/* Executive Life */}
                  {(() => {
                    const executiveAchievements = (member.achievements as Achievement[]).filter((a: any) => a.stage === 'executive')
                    return executiveAchievements.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--warning)' }}>Executive Life</h4>
                        <div className="space-y-2">
                          {executiveAchievements.map(a => (
                            <div key={a.id} className="flex items-start gap-3 rounded-lg p-3" style={{ background: 'var(--bg)' }}>
                              {a.image_url && <img src={a.image_url} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />}
                              <div className="flex-1">
                                <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>{a.title}</p>
                                {a.description && <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{a.description}</p>}
                              </div>
                              <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                                style={{
                                  background: a.status === 'approved' ? 'rgba(var(--success-rgb), 0.1)' : 'rgba(255,165,0,0.1)',
                                  color: a.status === 'approved' ? 'var(--success)' : 'var(--warning)',
                                }}>
                                {a.status === 'approved' ? 'Approved' : 'Pending'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </div>
              )}
            </div>

            <button onClick={logout}
              className="w-full py-2.5 rounded-lg text-sm border transition-colors"
              style={{ borderColor: 'rgba(var(--danger-rgb), 0.4)', color: 'var(--danger-soft)' }}>
              Sign Out
            </button>
          </div>
        )}

        {/* TASKS */}
        {tab === 'tasks' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>My Tasks</h3>

            {tasksLoading ? (
              <div className="text-center py-8">
                <div className="inline-block w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
                  style={{ borderColor: 'var(--blue)', borderTopColor: 'transparent' }} />
              </div>
            ) : (
              <>
                {/* Going (In Progress) */}
                <div className="rounded-xl p-5" style={GLASS}>
                  <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--blue)' }}>
                    <ArrowRight size={14} /> Going ({tasks.going.length})
                  </h4>
                  {tasks.going.length === 0 ? (
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>No tasks in progress.</p>
                  ) : (
                    <div className="space-y-2">
                      {tasks.going.map((task: any) => (
                        <div key={task.assignment_id} className="rounded-lg p-3" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>{task.task_name}</p>
                              {task.task_description && (
                                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{task.task_description}</p>
                              )}
                              <div className="flex items-center gap-3 mt-2">
                                {task.task_department && (
                                  <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                                    {task.task_department}
                                  </span>
                                )}
                                {task.task_end && (
                                  <span className="text-xs flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                                    <Clock size={11} />
                                    Due: {new Date(task.task_end).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => markTaskComplete(task.assignment_id)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap"
                              style={{ background: 'rgba(var(--success-rgb), 0.1)', color: 'var(--success)', border: '1px solid rgba(var(--success-rgb), 0.3)' }}>
                              Mark Complete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Completed */}
                <div className="rounded-xl p-5" style={GLASS}>
                  <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--success)' }}>
                    <CheckCircle size={14} /> Completed ({tasks.completed.length})
                  </h4>
                  {tasks.completed.length === 0 ? (
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>No completed tasks yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {tasks.completed.map((task: any) => (
                        <div key={task.assignment_id} className="rounded-lg p-3" style={{ background: 'var(--bg)', border: '1px solid rgba(var(--success-rgb), 0.2)' }}>
                          <div className="flex items-start gap-3">
                            <CheckCircle size={16} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--success)' }} />
                            <div className="flex-1">
                              <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>{task.task_name}</p>
                              {task.task_description && (
                                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{task.task_description}</p>
                              )}
                              <div className="flex items-center gap-3 mt-2">
                                {task.task_department && (
                                  <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(var(--success-rgb), 0.1)', color: 'var(--success)' }}>
                                    {task.task_department}
                                  </span>
                                )}
                                {task.completed_at && (
                                  <span className="text-xs" style={{ color: 'var(--muted)' }}>
                                    Completed: {new Date(task.completed_at).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Passed (Overdue) */}
                <div className="rounded-xl p-5" style={GLASS}>
                  <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--danger-soft)' }}>
                    <X size={14} /> Passed ({tasks.passed.length})
                  </h4>
                  {tasks.passed.length === 0 ? (
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>No overdue tasks.</p>
                  ) : (
                    <div className="space-y-2">
                      {tasks.passed.map((task: any) => (
                        <div key={task.assignment_id} className="rounded-lg p-3" style={{ background: 'var(--bg)', border: '1px solid rgba(var(--danger-rgb), 0.2)' }}>
                          <div className="flex items-start gap-3">
                            <X size={16} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--danger-soft)' }} />
                            <div className="flex-1">
                              <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>{task.task_name}</p>
                              {task.task_description && (
                                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{task.task_description}</p>
                              )}
                              <div className="flex items-center gap-3 mt-2">
                                {task.task_department && (
                                  <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(var(--danger-rgb), 0.1)', color: 'var(--danger-soft)' }}>
                                    {task.task_department}
                                  </span>
                                )}
                                {task.task_end && (
                                  <span className="text-xs flex items-center gap-1" style={{ color: 'var(--danger-soft)' }}>
                                    <Clock size={11} />
                                    Was due: {new Date(task.task_end).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* HISTORY */}
        {tab === 'history' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>Activity History</h3>

            {/* Olympiad Submissions */}
            <div className="rounded-xl p-5" style={GLASS}>
              <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--white)' }}>
                <Trophy size={14} /> Olympiad Submissions
              </h4>
              {historyLoading ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading...</p>
              ) : historyData.olympiadSubmissions.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>You haven't participated in any olympiads yet.</p>
              ) : (
                <div className="space-y-2">
                  {historyData.olympiadSubmissions.map((submission: any) => (
                    <div key={submission.id} className="p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>
                            {submission.olympiads?.name || 'Olympiad'}
                          </p>
                          <div className="flex items-center gap-3 mt-1.5">
                            {submission.exam_submitted_at && (
                              <span className="text-xs flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                                <Clock size={11} />
                                Submitted: {new Date(submission.exam_submitted_at).toLocaleDateString()}
                              </span>
                            )}
                            {submission.olympiads?.result_published && submission.final_score != null && (
                              <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(var(--cat-purple-rgb), 0.1)', color: 'var(--cat-purple)' }}>
                                Score: {submission.final_score}
                              </span>
                            )}
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              submission.review_status === 'reviewed' ? 'bg-green-500/10 text-green-400' :
                              submission.review_status === 'pending' ? 'bg-yellow-500/10 text-yellow-400' :
                              'bg-gray-500/10 text-gray-400'
                            }`}>
                              {submission.review_status === 'reviewed' ? 'Reviewed' :
                               submission.review_status === 'pending' ? 'Under Review' :
                               submission.review_status || 'Pending'}
                            </span>
                          </div>
                          {submission.result_feedback && submission.olympiads?.result_published && (
                            <p className="text-xs mt-2 p-2 rounded" style={{ background: 'var(--bg)', color: 'var(--muted)' }}>
                              {submission.result_feedback}
                            </p>
                          )}
                          {/* Organizer's choice — only shown once they've turned this on for the olympiad */}
                          {submission.olympiads?.annotations_published && submission.answer_sheet_url && (
                            <button onClick={() => setViewingAnnotatedSubmission(submission)}
                              className="text-xs mt-2 px-2.5 py-1 rounded inline-flex items-center gap-1.5 font-medium"
                              style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)', border: '1px solid rgba(var(--blue-rgb), 0.25)' }}>
                              <FileText size={12} /> View marked answer sheet
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Activity Participations */}
            <div className="rounded-xl p-5" style={GLASS}>
              <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--white)' }}>
                <CalendarCheck size={14} /> Activity Participations
              </h4>
              {myRegistrations.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>You haven't participated in any activities yet.</p>
              ) : (
                <div className="space-y-2">
                  {myRegistrations.map(reg => (
                    <div key={reg.id} className="flex items-center justify-between p-3 rounded-lg"
                      style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
                      <div>
                        <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>{reg.session?.title || 'Activity'}</p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{reg.category?.name || 'Registration'}</p>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(var(--cat-teal-rgb), 0.1)', color: 'var(--cat-teal)' }}>
                        Registered
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment History */}
            <div className="rounded-xl p-5" style={GLASS}>
              <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--white)' }}>
                <CreditCard size={14} /> Payment History
              </h4>
              {historyLoading ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading...</p>
              ) : historyData.paymentHistory.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>No payment transactions yet.</p>
              ) : (
                <div className="space-y-2">
                  {historyData.paymentHistory.map((payment: any) => (
                    <div key={payment.id} className="p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <p className="text-sm font-medium" style={{ color: 'var(--white)' }}>
                            {payment.activity_registrations?.activity_sessions?.activities?.title ||
                             payment.activity_registrations?.activity_sessions?.title ||
                             'Activity Payment'}
                          </p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <span className="text-xs" style={{ color: 'var(--muted)' }}>
                              {new Date(payment.created_at).toLocaleDateString()}
                            </span>
                            <span className="text-xs font-medium" style={{ color: 'var(--white)' }}>
                              {payment.amount} {payment.currency || 'BDT'}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              payment.status === 'valid' ? 'bg-green-500/10 text-green-400' :
                              payment.status === 'pending' ? 'bg-yellow-500/10 text-yellow-400' :
                              payment.status === 'failed' ? 'bg-red-500/10 text-red-400' :
                              'bg-gray-500/10 text-gray-400'
                            }`}>
                              {payment.status === 'valid' ? 'Successful' :
                               payment.status === 'pending' ? 'Pending' :
                               payment.status === 'failed' ? 'Failed' :
                               payment.status || 'Unknown'}
                            </span>
                          </div>
                          {payment.tran_id && (
                            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                              Transaction ID: {payment.tran_id}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ACTIVITIES & EVENTS */}
        {tab === 'activities' && (
          <div className="space-y-6">

            {/* ── Registered Events ─────────────────────────────────── */}
            <div>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
                <Ticket size={14} /> Registered Events
              </h3>
              {regsLoading ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading your registrations…</p>
              ) : myRegistrations.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>You haven't registered for any events yet.</p>
              ) : (
                <div className="space-y-3">
                  {(() => {
                    // Group by event (session). A user may have registered in
                    // multiple segments of one event, so one wedge per event
                    // with every registered subsegment listed underneath it.
                    const groups: Record<string, { session: any; regs: any[] }> = {}
                    for (const r of myRegistrations) {
                      const sid = r.session?.id || r.activity_session_id
                      if (!groups[sid]) groups[sid] = { session: r.session, regs: [] }
                      groups[sid].regs.push(r)
                    }
                    return Object.values(groups).map(({ session, regs }) => (
                      <div key={session?.id || regs[0].activity_session_id} className="rounded-2xl overflow-hidden"
                        style={GLASS}>
                        <div className="flex items-center justify-between gap-3 p-4" style={{ borderBottom: '1px solid var(--border)' }}>
                          <div className="flex items-center gap-3 min-w-0">
                            {session?.cover_image_url && (
                              <img src={session.cover_image_url} alt={session.title}
                                className="w-11 h-11 rounded-lg object-cover flex-shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate" style={{ color: 'var(--white)' }}>
                                {session?.title || 'Event'}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                {session?.reg_status && (
                                  <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold"
                                    style={{ background: 'rgba(255, 176, 32, 0.1)', color: '#ffb020' }}>
                                    {session.reg_status}
                                  </span>
                                )}
                                <span className="text-xs" style={{ color: 'var(--muted)' }}>
                                  {regs.length} segment{regs.length === 1 ? '' : 's'} registered
                                </span>
                              </div>
                            </div>
                          </div>
                          {session?.slug && (
                            <Link href={`/activities/${session.slug}/dashboard`}
                              className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold"
                              style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)', border: '1px solid rgba(var(--blue-rgb), 0.3)', whiteSpace: 'nowrap' }}>
                              Dashboard →
                            </Link>
                          )}
                        </div>

                        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                          {regs.map(reg => {
                            const summary = reg.submission_summary
                            const finalSub = summary?.final
                            const draftCount = summary?.draft_count || 0
                            return (
                              <div key={reg.id} className="p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold" style={{ color: 'var(--white)' }}>
                                      {reg.category?.name || 'Registration'}
                                    </p>
                                    {reg.project_name && (
                                      <p className="text-xs mt-0.5" style={{ color: 'var(--blue)' }}>Project: {reg.project_name}</p>
                                    )}
                                    <div className="flex gap-2 mt-1.5 flex-wrap">
                                      {reg.category?.schedule_date ? (
                                        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--cat-teal)' }}>
                                          <CalendarDays size={11} /> {new Date(reg.category.schedule_date).toLocaleDateString('en-BD', { month: 'short', day: 'numeric' })}
                                          {reg.category?.schedule_time && ` ${reg.category.schedule_time}`}
                                        </span>
                                      ) : reg.session?.reg_deadline && (
                                        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--cat-teal)' }}>
                                          <CalendarDays size={11} /> Deadline {new Date(reg.session.reg_deadline).toLocaleDateString('en-BD', { month: 'short', day: 'numeric' })}
                                        </span>
                                      )}
                                      {reg.payment_status && reg.payment_status !== 'not_required' && (
                                        <span className="text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1" style={{
                                          background: reg.payment_status === 'paid' ? 'rgba(var(--success-rgb), 0.1)' : 'rgba(var(--warning-rgb), 0.1)',
                                          color: reg.payment_status === 'paid' ? 'var(--success)' : 'var(--warning)',
                                        }}>
                                          <CreditCard size={10} /> {reg.payment_status}
                                        </span>
                                      )}
                                    </div>

                                    {/* Submission / olympiad status — only shown when submission is enabled or olympiad is linked */}
                                    {(reg.category?.submission?.enabled || reg.category?.linked_olympiad_id) && (
                                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                                        {finalSub ? (
                                          <span className="text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1" style={{ background: 'rgba(var(--success-rgb), 0.1)', color: 'var(--success)' }}>
                                            <CheckCircle size={10} /> Final submitted {new Date(finalSub.updated_at || finalSub.created_at).toLocaleDateString('en-BD', { month: 'short', day: 'numeric' })}
                                          </span>
                                        ) : (
                                          <span className="text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1" style={{ background: 'rgba(var(--warning-rgb), 0.1)', color: 'var(--warning)' }}>
                                            <PenLine size={10} /> Not finalized yet
                                          </span>
                                        )}
                                        {draftCount > 0 && (
                                          <span className="text-xs" style={{ color: 'var(--muted)' }}>
                                            + {draftCount} intermediate {draftCount === 1 ? 'entry' : 'entries'} saved
                                          </span>
                                        )}
                                        {reg.olympiad && reg.session?.slug ? (
                                          <Link href={`/activities/${reg.session.slug}/dashboard?reg=${reg.id}`}
                                            className="text-xs underline flex items-center gap-1" style={{ color: 'var(--blue)' }}>
                                            <Trophy size={10} /> {reg.olympiad.name} <ExternalLink size={9} />
                                          </Link>
                                        ) : reg.olympiad ? (
                                          <span className="text-xs flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                                            <Trophy size={10} /> {reg.olympiad.name}
                                          </span>
                                        ) : null}
                                      </div>
                                    )}
                                  </div>
                                  {reg.session?.slug && (
                                    <Link href={`/activities/${reg.session.slug}/dashboard?reg=${reg.id}`}
                                      className="flex-shrink-0 text-xs underline whitespace-nowrap"
                                      style={{ color: 'var(--blue)' }}>
                                      Open →
                                    </Link>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ))
                  })()}
                </div>
              )}
            </div>

            {/* ── All Activities ────────────────────────────────────── */}
            <div>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
                <CalendarDays size={14} /> All Activities
              </h3>
              {activities.length === 0
                ? <p className="text-sm" style={{ color: 'var(--muted)' }}>No activities published yet.</p>
                : [...activities].sort((a, b) => {
                    // Live (registration currently open) and new/upcoming
                    // activities are what people actually need to act on,
                    // so they lead the list regardless of session_date —
                    // past/archived activities fall to the bottom.
                    const tier = (x: any) => {
                      const isLive = !!x.registration_enabled && typeof x.reg_status === 'string' && /open/i.test(x.reg_status)
                      if (isLive) return 0
                      if (x.is_upcoming) return 1
                      return 2
                    }
                    const ta = tier(a), tb = tier(b)
                    if (ta !== tb) return ta - tb
                    const da = a.session_date ? new Date(a.session_date).getTime() : 0
                    const db = b.session_date ? new Date(b.session_date).getTime() : 0
                    return db - da
                  }).map(a => {
                    const isLive = !!a.registration_enabled && typeof a.reg_status === 'string' && /open/i.test(a.reg_status)
                    const isNew = !isLive && !!a.is_upcoming
                    return (
                      <Link key={a.id} href={`/activities/${a.slug}`} className="block rounded-xl overflow-hidden transition-transform hover:-translate-y-0.5 mb-3"
                        style={GLASS}>
                        {a.cover_image_url && (
                          <img src={a.cover_image_url} alt={a.title} className="w-full h-40 object-cover" />
                        )}
                        <div className="p-4 flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isLive && (
                                <span className="text-xs px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1" style={{ background: 'rgba(var(--success-rgb), 0.15)', color: 'var(--success)' }}>
                                  <Zap size={10} /> Live
                                </span>
                              )}
                              {isNew && (
                                <span className="text-xs px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1" style={{ background: 'rgba(var(--blue-rgb), 0.15)', color: 'var(--blue)' }}>
                                  <Sparkles size={10} /> New
                                </span>
                              )}
                              {a.activity_types?.name && (
                                <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                                  {a.activity_types.name}
                                </span>
                              )}
                            </div>
                            <h4 className="font-semibold mt-2 truncate" style={{ color: 'var(--white)' }}>{a.title}</h4>
                            {a.session_date && (
                              <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                                <CalendarCheck size={11} className="inline mr-1 -mt-0.5" /> {new Date(a.session_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                              </p>
                            )}
                          </div>
                          {/* If member already registered for this session, show dashboard link */}
                          {myRegistrations.find(r => r.session?.id === a.id) && (
                            <span className="text-xs px-2 py-1 rounded-full flex-shrink-0 inline-flex items-center gap-1" style={{ background: 'rgba(var(--cat-teal-rgb), 0.1)', color: 'var(--cat-teal)' }}>
                              <CheckCircle size={11} /> Registered
                            </span>
                          )}
                        </div>
                      </Link>
                    )
                  })}
            </div>

          </div>
        )}

        {/* CHAT & COMMUNITY */}
        {tab === 'chat' && (
          <div className="space-y-4">
            {/* ANNOUNCEMENTS */}
            <div className="rounded-xl p-5" style={GLASS}>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
                <Megaphone size={14} /> Announcements
              </h3>
              {announcements.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>No announcements yet.</p>
              ) : (
                <div className="space-y-3">
                  {announcements.slice(0, 3).map(ann => (
                    <div key={ann.id} className="rounded-lg p-3" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                      {ann.title && <p className="text-sm font-semibold mb-1" style={{ color: 'var(--white)' }}>{ann.title}</p>}
                      <p className="text-xs" style={{ color: 'var(--muted)', whiteSpace: 'pre-wrap' }}>{ann.body}</p>
                      <p className="text-xs mt-2" style={{ color: 'var(--border-soft)' }}>
                        {new Date(ann.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CHAT ROOMS LINK */}
            <Link href="/dashboard/chat"
              className="flex items-center gap-3 rounded-xl p-4 transition-all hover:-translate-y-0.5"
              style={{ background: 'rgba(var(--blue-rgb), 0.1)', border: '1px solid rgba(var(--blue-rgb), 0.3)' }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(var(--blue-rgb), 0.2)' }}>
                <MessageCircle size={18} style={{ color: 'var(--blue)' }} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: 'var(--white)' }}>Chat Rooms</p>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Club chats & public discussions</p>
              </div>
              <ArrowRight size={16} style={{ color: 'var(--blue)' }} />
            </Link>

            {messengerLink && (
              <a href={messengerLink} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl p-4 transition-all hover:-translate-y-0.5"
                style={{ background: 'rgba(0,132,255,0.1)', border: '1px solid rgba(0,132,255,0.3)' }}>
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(0,132,255,0.2)' }}>
                  <MessageCircle size={18} style={{ color: '#5ab0ff' }} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold" style={{ color: 'var(--white)' }}>Messenger Group</p>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>External group chat</p>
                </div>
              </a>
            )}

            {/* SHOUTBOX (Recent Posts) */}
            <h3 className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>
              <MessageCircle size={14} /> Recent Posts
            </h3>
            <div className="rounded-xl p-4" style={GLASS}>
              <div className="flex gap-2 mb-3">
                <input value={shoutMessage} onChange={e => setShoutMessage(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !shoutPosting) postShout() }}
                  placeholder="Share something with the club..." maxLength={500}
                  className="flex-1 px-3 py-2 rounded-lg text-sm outline-none border"
                  style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />
                <button onClick={postShout} disabled={shoutPosting || !shoutMessage.trim()}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-black disabled:opacity-40"
                  style={{ background: 'var(--blue)' }}>
                  {shoutPosting ? '...' : 'Post'}
                </button>
              </div>
              {shoutError && <p className="text-xs mb-2" style={{ color: 'var(--danger-soft)' }}>{shoutError}</p>}
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {shoutPosts.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>No posts yet — be the first to say something!</p>
                ) : shoutPosts.map(p => (
                  <div key={p.id} className="text-sm pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
                    <span className="font-semibold" style={{ color: 'var(--blue)' }}>{p.full_name}</span>
                    <span className="ml-2" style={{ color: 'var(--white)' }}>{p.message}</span>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                      {new Date(p.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SURVEYS */}
        {tab === 'surveys' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>Open Surveys</h3>
            {surveysLoading ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading...</p>
            ) : surveys.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>No surveys open for you right now.</p>
            ) : surveys.map(sv => (
              <div key={sv.id} className="rounded-xl p-5" style={GLASS}>
                <h4 className="font-bold text-lg" style={{ color: 'var(--white)' }}>{sv.title}</h4>
                {sv.description && <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{sv.description}</p>}
                <p className="text-xs mt-2" style={{ color: 'var(--border-soft)' }}>{sv.question_count} question{sv.question_count === 1 ? '' : 's'}</p>
                <button onClick={() => setOpenSurveyId(sv.id)}
                  className="inline-flex items-center gap-1.5 mt-3 text-sm px-4 py-2 rounded-lg text-black font-semibold"
                  style={{ background: 'var(--blue)' }}>
                  Answer Now <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* PUBLICATIONS */}
        {tab === 'publications' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm" style={{ color: 'var(--muted)', fontFamily: 'inherit' }}>Publications</h3>
            {publications.length === 0
              ? <p className="text-sm" style={{ color: 'var(--muted)' }}>No publications available yet.</p>
              : publications.map(p => (
                <div key={p.id} className="rounded-xl p-4 flex gap-4"
                  style={GLASS}>
                  {p.cover_image_url
                    ? <img src={p.cover_image_url} alt={p.title} className="w-16 h-20 object-cover rounded-lg flex-shrink-0" />
                    : <div className="w-16 h-20 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: 'rgba(var(--blue-rgb), 0.08)', border: '1px solid var(--border)', color: 'var(--muted)' }}><FileText size={20} /></div>
                  }
                  <div className="flex-1 min-w-0">
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)' }}>
                      {p.category} {p.published_year && `· ${p.published_year}`}
                    </span>
                    <h4 className="font-semibold mt-1 truncate" style={{ color: 'var(--white)' }}>{p.title}</h4>
                    <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--muted)' }}>{p.description}</p>
                    {p.pdf_url && (
                      <a href={p.pdf_url} target="_blank"
                        className="inline-block mt-2 text-xs font-medium hover:underline"
                        style={{ color: 'var(--blue)' }}>
                        Download PDF →
                      </a>
                    )}
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {/* CONTACT US — message box: professional obligation / report a problem / tell us something */}
        {tab === 'contact' && <ContactPanel />}

        {/* CONTROL ROOM (Executives Only) */}
        {tab === 'control' && member?.stage === 'executive' && (
          <div className="space-y-4">
            <div className="rounded-xl p-5" style={{ background: 'linear-gradient(135deg, rgba(255,165,0,0.1), rgba(255,69,0,0.1))', border: '1px solid rgba(255,165,0,0.3)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Award size={18} style={{ color: 'var(--warning)' }} />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--warning)', fontFamily: 'inherit' }}>Executive Control Room</h3>
              </div>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>Manage departments, assign tasks, and oversee club operations.</p>
            </div>

            {/* Task Management */}
            <div className="rounded-xl p-5" style={GLASS}>
              <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--white)' }}>
                <CheckCircle size={14} /> Task Management
              </h4>
              <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
                Create and assign tasks to members across departments.
              </p>
              <Link href="/admin/tasks"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ background: 'rgba(var(--blue-rgb), 0.1)', color: 'var(--blue)', border: '1px solid rgba(var(--blue-rgb), 0.3)' }}>
                Manage Tasks <ArrowRight size={14} />
              </Link>
            </div>

            {/* Department Overview */}
            <div className="rounded-xl p-5" style={GLASS}>
              <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--white)' }}>
                <User size={14} /> Departments
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {['Administration', 'Project', 'Publication', 'ICT', 'LWS', 'Quiz', 'R&D'].map(dept => (
                  <div key={dept} className="rounded-lg p-3 text-center" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <p className="text-xs font-medium" style={{ color: 'var(--white)' }}>{dept}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="rounded-xl p-5" style={GLASS}>
              <h4 className="font-semibold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--white)' }}>
                Quick Actions
              </h4>
              <div className="space-y-2">
                <Link href="/admin/members"
                  className="flex items-center justify-between p-3 rounded-lg transition-colors"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <span className="text-sm" style={{ color: 'var(--white)' }}>Manage Members</span>
                  <ArrowRight size={14} style={{ color: 'var(--blue)' }} />
                </Link>
                <Link href="/admin/activities"
                  className="flex items-center justify-between p-3 rounded-lg transition-colors"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <span className="text-sm" style={{ color: 'var(--white)' }}>Manage Activities</span>
                  <ArrowRight size={14} style={{ color: 'var(--blue)' }} />
                </Link>
                <Link href="/admin/announcements"
                  className="flex items-center justify-between p-3 rounded-lg transition-colors"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  <span className="text-sm" style={{ color: 'var(--white)' }}>Send Announcements</span>
                  <ArrowRight size={14} style={{ color: 'var(--blue)' }} />
                </Link>
              </div>
            </div>
          </div>
        )}

        </div>
      </div>

      {showClubMembershipModal && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(2,8,16,0.85)' }}
          onClick={() => { if (!clubAppSubmitting) { setShowClubMembershipModal(false); setClubAppError('') } }}>
          <div className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border p-6"
            style={{ background: 'var(--bg2)', borderColor: 'var(--border)' }} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-1">
              <h3 className="font-bold text-sm flex items-center gap-2" style={{ color: 'var(--white)', fontFamily: 'inherit' }}>
                <IdCard size={16} style={{ color: 'var(--blue)' }} /> Apply for Club Membership
              </h3>
              <button onClick={() => { setShowClubMembershipModal(false); setClubAppError('') }} style={{ color: 'var(--muted)' }} aria-label="Close"><X size={18} /></button>
            </div>
            <p className="text-xs mt-2 mb-4" style={{ color: 'var(--muted)' }}>
              Submit your College Roll, Batch, Department, and payment slip photo to apply for NDSC club membership.
            </p>

            <div className="space-y-3">
              <input
                value={clubAppForm.college_roll}
                onChange={e => setClubAppForm(p => ({ ...p, college_roll: e.target.value }))}
                placeholder="College Roll (8 digits)"
                maxLength={8}
                className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />

              <input
                value={clubAppForm.batch}
                onChange={e => setClubAppForm(p => ({ ...p, batch: e.target.value }))}
                placeholder="Batch (e.g., 2024)"
                className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }} />

              <select
                value={clubAppForm.department}
                onChange={e => setClubAppForm(p => ({ ...p, department: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm outline-none border"
                style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'var(--border)', color: 'var(--white)' }}>
                <option value="">Select Department</option>
                <option value="Science">Science</option>
                <option value="Business Studies">Business Studies</option>
                <option value="Humanities">Humanities</option>
              </select>

              <label className="flex flex-col items-center justify-center w-full h-28 rounded-lg border-2 border-dashed cursor-pointer"
                style={{ borderColor: clubAppSlipFile ? 'var(--blue)' : 'var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="hidden"
                  disabled={clubAppSubmitting} onChange={e => setClubAppSlipFile(e.target.files?.[0] || null)} />
                {clubAppSlipFile ? (
                  <div className="text-center">
                    <CheckCircle size={22} style={{ color: 'var(--blue)' }} className="mx-auto mb-1" />
                    <p className="text-xs font-medium" style={{ color: 'var(--blue)' }}>{clubAppSlipFile.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>Tap to change</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload size={20} className="mx-auto mb-1.5" style={{ color: 'var(--muted)' }} />
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>Upload payment slip photo — max 10MB</p>
                  </div>
                )}
              </label>

              {clubAppError && <p className="text-xs" style={{ color: 'var(--danger-soft)' }}>{clubAppError}</p>}

              <button onClick={submitClubMembership} disabled={clubAppSubmitting}
                className="w-full mt-4 py-2.5 rounded-lg text-sm font-bold text-black disabled:opacity-50"
                style={{ background: 'var(--blue)' }}>
                {clubAppSubmitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingAnnotatedSubmission && (
        <AnnotationViewer
          imageUrl={viewingAnnotatedSubmission.answer_sheet_url}
          initialAnnotations={viewingAnnotatedSubmission.annotations || []}
          initialScore={viewingAnnotatedSubmission.final_score ?? ''}
          initialNote={viewingAnnotatedSubmission.organizer_note || ''}
          readOnly
          onClose={() => setViewingAnnotatedSubmission(null)}
        />
      )}

      {openSurveyId && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ background: 'rgba(2,8,16,0.85)' }} onClick={() => setOpenSurveyId(null)}>
          <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border p-6"
            style={{ background: 'var(--bg2)', borderColor: 'var(--border)' }} onClick={e => e.stopPropagation()}>
            <div className="flex justify-end mb-1">
              <button onClick={() => setOpenSurveyId(null)} style={{ color: 'var(--muted)' }} aria-label="Close"><X size={18} /></button>
            </div>
            <SurveyForm surveyId={openSurveyId} compact onSubmitted={() => {
              setSurveys(prev => prev.filter(s => s.id !== openSurveyId))
              setTimeout(() => setOpenSurveyId(null), 1400)
            }} />
          </div>
        </div>
      )}
    </div>
  )
}
