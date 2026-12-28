import { Orrery } from '@/components/auth/AccountFrame'
import { ArrowUpRight } from 'lucide-react'
import { redirect } from 'next/navigation'
import { authCookies } from '@/lib/config/site'
import { readSessionCookie } from '@/lib/api/session-cookie'
import { Users, CalendarDays, BookOpen, UserCog, Trophy, Megaphone, Wrench, Bot, MessageSquare, FileText, UserPlus, ClipboardList, Workflow, Film, KeyRound, MessageCircle } from 'lucide-react'

const DASHBOARD_CARDS = [
  { label: 'Members', icon: Users, href: '/admin/members', desc: 'Manage member registrations' },
  { label: 'Executives', icon: UserCog, href: '/admin/executives', desc: 'Manage full club' },
  { label: 'Activities', icon: CalendarDays, href: '/admin/activities', desc: 'Events, workshops, seminars' },
  { label: 'Olympiads', icon: Trophy, href: '/admin/olympiads', desc: 'Manage olympiad registrations' },
  { label: 'Publications', icon: BookOpen, href: '/admin/publications', desc: 'Upload & manage PDFs' },
  { label: 'Science Media', icon: Film, href: '/admin/science-media', desc: 'Manage science media content' },
  { label: 'Credentials', icon: KeyRound, href: '/admin/credentials', desc: 'WhatsApp service URL & token' },
  { label: 'Surveys', icon: ClipboardList, href: '/admin/surveys', desc: 'Create and manage surveys' },
  { label: 'Notices', icon: Megaphone, href: '/admin/notices', desc: 'Batch & college dashboard notices' },
  { label: 'Messages', icon: MessageCircle, href: '/admin/messages', desc: 'Read and resolve member messages' },
  { label: 'Chat & Voting', icon: MessageSquare, href: '/admin/chat', desc: 'Manage chat rooms and polls' },
  { label: 'Form Builder', icon: Workflow, href: '/admin/form-builder', desc: 'Visual form graph builder' },
  { label: 'Form Configs', icon: FileText, href: '/admin/forms', desc: 'Configure form templates & themes' },
  { label: 'Manage Accounts', icon: UserPlus, href: '/admin/accounts', desc: 'Stats, CSV export & bulk add' },
  { label: 'Fix Upload URLs', icon: Wrench, href: '/admin/fix-urls', desc: 'Fix broken image/file URLs in database' },
  { label: 'AI ChatBot', icon: Bot, href: 'https://ndsc-ai-bot.foysalmahmud1627.workers.dev/logs', desc: 'NDSC AI LightHouse' },
]

export default async function AdminDashboard() {
  const session = await readSessionCookie<{ email?: string }>(authCookies.admin)
  if (!session) redirect('/admin/login')

  const adminEmail = session.email || 'Admin'

  return (
    <div className="admin-overview">
      <header className="nd-admin-title">
        <Orrery />
        <div className="admin-edition">Notre Dame Science Club</div>
        <h1>Dashboard</h1>
        <p>Welcome back, <strong>{adminEmail}</strong></p>
      </header>

      <div className="nd-admin-directory">
        {DASHBOARD_CARDS.map((card, index) => (
          <a
            key={card.href}
            data-position={String(index + 1).padStart(2, '0')}
            href={card.href}
            className="admin-tool"
          >
            <div className="admin-tool-symbol"><card.icon size={22} aria-hidden="true" /></div>
            <div className="admin-tool-copy">
              <h3>{card.label}</h3>
              <p>{card.desc}</p>
            </div>
            <ArrowUpRight size={17} className="admin-tool-arrow" aria-hidden="true" />
          </a>
        ))}
      </div>
    </div>
  )
}
