"use client";
import ClubOrbit from "@/components/layout/ClubOrbit";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Play, FileText, Mic, ChevronDown, ChevronUp, Search, X, Image as ImageIcon, Images, CalendarDays, MapPin, Clock, Microscope, ArrowRight } from "lucide-react";
import { ActivityIcon } from "@/lib/activityIcons";
import { useMyActivityRegistrations } from "@/hooks/useMyActivityRegistrations";
import Link from "next/link";

type ActivityType = {
  id: string; name: string; slug: string; icon: string;
  description: string; display_order: number; group_by_version: boolean;
};
type ActivityVersion = {
  id: string; activity_type_id: string; version_number: number;
  version_label: string; year_start: number; year_end: number | null;
  description: string; is_pinned?: boolean; is_highlighted?: boolean;
};
type ActivitySession = {
  id: string; activity_version_id: string; activity_type_id: string;
  title: string; slug: string;
  event_start: string | null; event_end: string | null; // legacy range fields, kept for old rows
  session_date: string; location: string; // session_date kept for backward compatibility
  description: string; cover_image_url: string; youtube_url: string;
  pdf_url: string; gallery_urls: string[]; is_published: boolean;
  is_upcoming?: boolean; registration_enabled?: boolean; registration_note?: string;
  event_dates?: string[]; image_display_mode?: string;
};

function getYoutubeId(url: string) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
  return m ? m[1] : null;
}

/* ── Skeleton Loader ─────────────────────────────────────────────
   3-card skeleton grid that matches the SessionCard shape. Replaces
   the old "Loading..." text. The skeletons have a subtle shimmer via
   a CSS gradient that drifts across — see globals.css .skeleton.
   No JS animation needed; pure CSS, respects prefers-reduced-motion. */
function SkeletonCard() {
  return (
    <div className="rounded-2xl border overflow-hidden" style={{ borderColor: "var(--border)", background: "var(--card)" }}>
      <div className="skeleton w-full" style={{ height: 200 }} />
      <div className="p-5 space-y-3">
        <div className="skeleton h-4 rounded" style={{ width: "75%" }} />
        <div className="skeleton h-3 rounded" style={{ width: "92%" }} />
        <div className="skeleton h-3 rounded" style={{ width: "60%" }} />
      </div>
    </div>
  );
}
function ActivitiesSkeleton() {
  return (
    <div>
      <div className="mb-12">
        <div className="skeleton h-3 rounded mb-3" style={{ width: 120 }} />
        <div className="skeleton h-9 rounded mb-3" style={{ width: "40%" }} />
        <div className="skeleton h-3 rounded" style={{ width: "55%" }} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <SkeletonCard /><SkeletonCard /><SkeletonCard />
      </div>
    </div>
  );
}

/* ── Session Card ─────────────────────────────────────────────── */
function SessionCard({ s, isMember, regsLoading, getRegistrationForSession, versionLabel }: {
  s: ActivitySession;
  isMember: boolean;
  regsLoading: boolean;
  getRegistrationForSession: (sessionId: string) => { id: string } | null;
  versionLabel?: string | null;
}) {
  const router = useRouter();
  const ytId = getYoutubeId(s.youtube_url);
  const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : s.cover_image_url;
  const registrationTurnedOn = s.is_upcoming && s.registration_enabled;
  // The Form Builder graph is the only registration system now (same one
  // the event detail page checks). A session can have registration
  // "turned on" before its form is actually built, so we confirm a graph
  // exists before showing a REGISTER button that would otherwise dead-end.
  const [hasFormGraph, setHasFormGraph] = useState<boolean | null>(null);
  useEffect(() => {
    if (!registrationTurnedOn) return;
    let cancelled = false;
    fetch(`/api/public/form-graph?owner_kind=activity&owner_id=${s.id}`)
      .then(r => { if (!cancelled) setHasFormGraph(r.ok); })
      .catch(() => { if (!cancelled) setHasFormGraph(false); });
    return () => { cancelled = true; };
  }, [registrationTurnedOn, s.id]);
  const canRegister = registrationTurnedOn && hasFormGraph === true;
  const formPending = registrationTurnedOn && hasFormGraph === false;

  // Already-registered check. Previously this only ever looked at the
  // localStorage/cookie device markers the register flow writes on
  // completion — which go stale across devices, cleared storage, or a
  // member logging in after registering anonymously. For a logged-in
  // member we use server truth (getRegistrationForSession, passed down
  // from a single useMyActivityRegistrations call in the parent — one
  // fetch for the whole grid, not one per card); anonymous visitors
  // still fall back to the device marker since there's nothing else to
  // check for them.
  const [deviceRegId, setDeviceRegId] = useState<string | null>(null);
  const [deviceRegChecked, setDeviceRegChecked] = useState(false);
  useEffect(() => {
    try {
      const fromLocal = localStorage.getItem(`ndsc_reg_${s.id}`) || localStorage.getItem('ndsc_activity_reg_id');
      const cookieMatch = document.cookie.match(new RegExp(`(?:^|; )ndsc_form_done_activity_${s.id}=([^;]*)`));
      setDeviceRegId(fromLocal || (cookieMatch ? decodeURIComponent(cookieMatch[1]) : null));
    } catch { /* ignore — storage may be unavailable */ }
    setDeviceRegChecked(true);
  }, [s.id]);
  const regChecked = deviceRegChecked && !regsLoading;
  const serverReg = isMember ? getRegistrationForSession(s.id) : null;
  const hasReg = isMember ? !!serverReg : !!deviceRegId;
  // The id /activities/[slug]/dashboard actually needs via ?reg=<id> — it
  // has no concept of member accounts, only a registration id (from the
  // URL or its own localStorage key). Server truth telling us hasReg=true
  // doesn't by itself get that id to the dashboard page; without passing
  // it explicitly, a member registered from a different device than the
  // one they're browsing on would land on "we couldn't find your
  // registration on this device" — which looks like being logged out.
  const dashboardRegId = serverReg?.id || deviceRegId;
  return (
    <div
      role="link" tabIndex={0}
      onClick={() => router.push(`/activities/${s.slug}`)}
      onKeyDown={(e) => { if (e.key === "Enter") router.push(`/activities/${s.slug}`); }}
      className="reveal card-lift group flex flex-col rounded-2xl border overflow-hidden cursor-pointer"
      style={{ borderColor: "var(--border)", background: "var(--card)" }}>
      {/* Cover — always rendered at the image's natural aspect ratio.
          The grid row will stretch cards in the same row to the tallest
          card's height, so the title/date/footer below stay aligned
          across cards even when the images themselves differ in shape.
          Background uses var(--bg2) so a transparent or small image
          doesn't reveal the page background. */}
      <div className="relative w-full overflow-hidden" style={{ background: "var(--bg2)" }}>
        {thumb ? (
          <img src={thumb} alt={s.title}
            width={640}
            height={400}
            loading="lazy"
            className="w-full h-auto block transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        ) : (
          <div className="w-full flex items-center justify-center opacity-20"
            style={{ aspectRatio: "16/10" }}>
            <ImageIcon size={48} />
          </div>
        )}
        {/* Bottom shadow overlay for legibility of any badge that sits on
            the image. Skipped on hover (full image visible). */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "linear-gradient(0deg,rgba(2,8,16,.75) 0%,transparent 60%)" }} />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{ background: "linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.4) 100%)" }}
        />
        {/* YouTube play badge — small, non-screaming */}
        {ytId && (
          <div className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-sm"
            style={{ background: "rgba(0,0,0,.55)", border: "1px solid rgba(255,255,255,.18)" }}>
            <Play size={13} fill="white" color="white" />
          </div>
        )}
        {/* PDF & gallery badges — small monochrome chips on the bottom edge
            of the cover, low-emphasis so they don't compete with the image. */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2">
          {s.pdf_url && (
            <span className="px-2 py-1 rounded-md text-[10px] font-black tracking-wider flex items-center gap-1 backdrop-blur-sm"
              style={{ background: "rgba(0,0,0,.55)", color: "var(--blue)", border: "1px solid rgba(var(--blue-rgb),.35)" }}>
              <FileText size={10} /> PDF
            </span>
          )}
          {s.gallery_urls?.length > 0 && (
            <span className="px-2 py-1 rounded-md text-[10px] font-black tracking-wider flex items-center gap-1 backdrop-blur-sm"
              style={{ background: "rgba(0,0,0,.55)", color: "#4ade80", border: "1px solid rgba(74,222,128,.35)" }}>
              <Images size={10} /> {s.gallery_urls.length}
            </span>
          )}
          {canRegister && regChecked && hasReg && (
            <span className="px-2 py-1 rounded-md text-[10px] font-black tracking-wider flex items-center gap-1 backdrop-blur-sm ml-auto"
              style={{ background: "rgba(0,0,0,.6)", color: "var(--cat-teal)", border: "1px solid rgba(52,211,153,.45)" }}>
              REGISTERED
            </span>
          )}
          {canRegister && (!regChecked || !hasReg) && (
            <span className="px-2 py-1 rounded-md text-[10px] font-black tracking-wider flex items-center gap-1 backdrop-blur-sm ml-auto"
              style={{ background: "rgba(0,0,0,.6)", color: "var(--blue)", border: "1px solid rgba(var(--blue-rgb),.45)" }}>
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute h-full w-full rounded-full opacity-70" style={{ background: "var(--blue)" }} />
                <span className="relative rounded-full h-1.5 w-1.5" style={{ background: "var(--blue)" }} />
              </span>
              REGISTRATION OPEN
            </span>
          )}
        </div>
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-sm group-hover:text-[var(--blue)] transition-colors line-clamp-2 flex-1"
            style={{ fontFamily: 'inherit' }}>{s.title}</h3>
          {versionLabel && (
            <span className="shrink-0 px-2 py-0.5 rounded text-[9px] font-black tracking-wider"
              style={{ background: "rgba(var(--blue-rgb), .12)", color: "var(--blue)", border: "1px solid rgba(var(--blue-rgb), .25)" }}>
              {versionLabel}
            </span>
          )}
        </div>
        {s.description && (
          <p className="text-xs leading-relaxed mb-3 line-clamp-2" style={{ color: "var(--muted)" }}>
            {s.description}
          </p>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 text-xs" style={{ color: "var(--muted)" }}>
          <div className="flex flex-col gap-1 min-w-0">
            {(s.event_dates?.length || s.event_start || s.session_date) && (
              <span className="inline-flex items-center gap-1 truncate">
                <CalendarDays size={12} />
                {s.event_dates && s.event_dates.length > 0 ? (
                  s.event_dates.length > 1
                    ? `${new Date(s.event_dates[0]).toLocaleDateString("en-BD", { day: "numeric", month: "short" })} – ${new Date(s.event_dates[s.event_dates.length - 1]).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" })} (${s.event_dates.length}-day event)`
                    : new Date(s.event_dates[0]).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" })
                ) : s.event_start ? (
                  s.event_end && s.event_end !== s.event_start
                    ? `${new Date(s.event_start).toLocaleDateString("en-BD", { day: "numeric", month: "short" })} – ${new Date(s.event_end).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" })}`
                    : new Date(s.event_start).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" })
                ) : (
                  new Date(s.session_date).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" })
                )}
              </span>
            )}
            {s.location && <span className="inline-flex items-center gap-1 truncate"><MapPin size={12} /> {s.location}</span>}
            {canRegister && s.registration_note && (
              <span className="inline-flex items-center gap-1 truncate" style={{ color: "var(--blue)" }}><Clock size={11} /> {s.registration_note}</span>
            )}
          </div>
          {canRegister ? (
            hasReg ? (
              <Link
                href={dashboardRegId ? `/activities/${s.slug}/dashboard?reg=${dashboardRegId}` : `/activities/${s.slug}/dashboard`}
                onClick={(e) => e.stopPropagation()}
                className="btn-outline shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-black tracking-widest"
                style={{ fontFamily: 'inherit' }}>
                MY DASHBOARD <ArrowRight size={12} className="cta-arrow" />
              </Link>
            ) : (
              <Link
                href={`/register/activity/${s.id}`}
                onClick={(e) => e.stopPropagation()}
                className="register-cta shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-black tracking-widest"
                style={{ fontFamily: 'inherit' }}>
                REGISTER <ArrowRight size={12} className="cta-arrow" />
              </Link>
            )
          ) : formPending ? (
            <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold tracking-widest px-3 py-1.5 rounded-lg"
              style={{ color: "var(--muted)", border: "1px solid var(--border)" }}>
              FORM COMING SOON
            </span>
          ) : (
            <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold tracking-widest px-3 py-1.5 rounded-lg"
              style={{ color: "var(--muted)", border: "1px solid var(--border)" }}>
              VIEW →
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Version Section ──────────────────────────────────────────── */
function VersionSection({ version, sessions, isMember, regsLoading, getRegistrationForSession }: {
  version: ActivityVersion; sessions: ActivitySession[];
  isMember: boolean; regsLoading: boolean; getRegistrationForSession: (sessionId: string) => { id: string } | null;
}) {
  const [open, setOpen] = useState(true);
  const published = sessions
    .filter(s => s.is_published)
    .sort((a, b) => new Date(b.session_date || 0).getTime() - new Date(a.session_date || 0).getTime());

  return (
    <div className="mb-10">
      <button onClick={() => setOpen(o => !o)}
        className="reveal w-full flex items-center gap-4 mb-6 group">
        <div className="flex items-center gap-3 flex-1">
          <div className="px-3 py-1 rounded-lg text-sm font-black"
            style={version.is_highlighted
              ? { background: "rgba(255, 176, 32, .18)", color: "#ffb020", border: "1px solid rgba(255, 176, 32, .45)", fontFamily: 'inherit' }
              : { background: "rgba(var(--blue-rgb), .15)", color: "var(--blue)", border: "1px solid rgba(var(--blue-rgb), .3)", fontFamily: 'inherit' }}>
            {version.version_label || `v${version.version_number}`}
          </div>
          <div className="text-left">
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              {version.year_start}{version.year_end ? ` – ${version.year_end}` : " – present"}
              {version.description && ` · ${version.description}`}
            </p>
          </div>
        </div>
        <div style={{ color: "var(--muted)" }}>
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {open && (
        published.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {published.map(s => <SessionCard key={s.id} s={s} isMember={isMember} regsLoading={regsLoading} getRegistrationForSession={getRegistrationForSession} />)}
          </div>
        ) : (
          <div className="text-center py-10" style={{ color: "var(--muted)" }}>
            <p className="text-sm">No sessions published yet.</p>
          </div>
        )
      )}
      <div className="mt-8 border-b" style={{ borderColor: "var(--border)" }} />
    </div>
  );
}

/* ── Dynamic Activity Tab ─────────────────────────────────────── */
function DynamicActivityTab({ type, isMember, regsLoading, getRegistrationForSession }: {
  type: ActivityType;
  isMember: boolean; regsLoading: boolean; getRegistrationForSession: (sessionId: string) => { id: string } | null;
}) {
  const [versions, setVersions] = useState<ActivityVersion[]>([]);
  const [sessionMap, setSessionMap] = useState<Record<string, ActivitySession[]>>({});
  const [directSessions, setDirectSessions] = useState<ActivitySession[]>([]);
  const [allSessions, setAllSessions] = useState<ActivitySession[]>([]);
  const [versionMap, setVersionMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // Load versions
        const vRes = await fetch(`/api/activity-versions-public?type_id=${type.id}`);
        let vData: ActivityVersion[] = [];
        if (vRes.ok) {
          try {
            const parsed = await vRes.json();
            vData = Array.isArray(parsed) ? parsed : [];
          } catch {
            vData = [];
          }
        }
        setVersions(vData);

        // Create version label map
        const vMap: Record<string, string> = {};
        vData.forEach(v => {
          vMap[v.id] = v.version_label || `v${v.version_number}`;
        });
        setVersionMap(vMap);

        // Load ALL sessions for this type
        const sRes = await fetch(`/api/activity-sessions-public?type_id=${type.id}`);
        let allSessions: ActivitySession[] = [];
        if (sRes.ok) {
          try {
            const parsed = await sRes.json();
            allSessions = Array.isArray(parsed) ? parsed : [];
          } catch {
            allSessions = [];
          }
        }

        if (type.group_by_version) {
          // Group by version (old behavior)
          const withVersion: Record<string, ActivitySession[]> = {};
          const withoutVersion: ActivitySession[] = [];

          allSessions.forEach(s => {
            if (s.activity_version_id) {
              if (!withVersion[s.activity_version_id]) withVersion[s.activity_version_id] = [];
              withVersion[s.activity_version_id].push(s);
            } else {
              withoutVersion.push(s);
            }
          });

          setSessionMap(withVersion);
          setDirectSessions(withoutVersion.sort((a, b) =>
            new Date(b.session_date || 0).getTime() - new Date(a.session_date || 0).getTime()
          ));
        } else {
          // Chronological list (new default behavior)
          setAllSessions(allSessions.sort((a, b) =>
            new Date(b.session_date || 0).getTime() - new Date(a.session_date || 0).getTime()
          ));
        }
      } catch {
        // Network error - set empty defaults
        setVersions([]);
        setSessionMap({});
        setDirectSessions([]);
        setAllSessions([]);
      }
      setLoading(false);
    };
    load();
  }, [type.id, type.group_by_version]);

  if (loading) return <ActivitiesSkeleton />;

  const hasContent = type.group_by_version
    ? (versions.length > 0 || directSessions.length > 0)
    : allSessions.length > 0;

  return (
    <div>
      {/* Header */}
      <div className="mb-12">
        <div className="reveal section-label mb-2 inline-flex items-center gap-1.5"><ActivityIcon icon={type.icon} size={13} /> Activity</div>
        <h2 className="reveal text-3xl font-black mb-2" style={{ fontFamily: 'inherit' }}>
          <span style={{ color: "var(--blue)" }}>{type.name.toUpperCase()}</span>
        </h2>
        {type.description && (
          <p className="reveal text-sm max-w-2xl" style={{ color: "var(--muted)", lineHeight: 1.7 }}>
            {type.description}
          </p>
        )}
      </div>

      {!hasContent ? (
        <div className="text-center py-24">
          <div className="mb-4 flex justify-center" style={{ color: 'var(--muted)' }}><ActivityIcon icon={type.icon} size={44} /></div>
          <p className="text-sm" style={{ color: "var(--muted)" }}>No sessions yet. Check back soon!</p>
        </div>
      ) : type.group_by_version ? (
        <>
          {/* Grouped by version display */}
          {versions
            .sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || b.version_number - a.version_number)
            .map(v => (
              <VersionSection key={v.id} version={v} sessions={sessionMap[v.id] || []} isMember={isMember} regsLoading={regsLoading} getRegistrationForSession={getRegistrationForSession} />
            ))
          }

          {/* Direct sessions (no version) */}
          {directSessions.filter(s => s.is_published).length > 0 && (
            <div>
              {versions.length > 0 && (
                <h3 className="reveal text-lg font-bold mb-6" style={{ fontFamily: 'inherit', color: "var(--muted)" }}>
                  Other Sessions
                </h3>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {directSessions.filter(s => s.is_published).map(s => (
                  <SessionCard key={s.id} s={s} isMember={isMember} regsLoading={regsLoading} getRegistrationForSession={getRegistrationForSession} />
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Chronological display with version badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {allSessions.filter(s => s.is_published).map(s => (
              <SessionCard
                key={s.id}
                s={s}
                isMember={isMember}
                regsLoading={regsLoading}
                getRegistrationForSession={getRegistrationForSession}
                versionLabel={s.activity_version_id ? versionMap[s.activity_version_id] : null}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ── Main Page ────────────────────────────────────────────────── */
function ActivitiesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "");
  const [types, setTypes] = useState<ActivityType[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const { isMember, loading: regsLoading, getRegistrationForSession } = useMyActivityRegistrations();

  useEffect(() => {
    fetch("/api/activity-types-public")
      .then(r => {
        if (!r.ok) return [];
        return r.json().catch(() => []);
      })
      .then(d => {
        if (Array.isArray(d)) {
          // Sort by display_order
          const sorted = d.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
          setTypes(sorted);
          if (!searchParams.get("tab") && sorted.length > 0) {
            setActiveTab(sorted[0].slug);
          }
        }
      })
      .catch(() => {
        setTypes([]);
      })
      .finally(() => setLoadingTypes(false));
  }, []);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t) setActiveTab(t);
  }, [searchParams]);

  const switchTab = (id: string) => {
    setActiveTab(id);
    router.push(`/activities?tab=${id}`, { scroll: false });
  };

  const activeType = types.find(t => t.slug === activeTab);

  return (
    <>
      {/* Tabs */}
      <div className="sticky z-30 border-b overflow-x-auto"
        style={{ top: "64px", background: "rgba(2,8,16,.97)", borderColor: "var(--border)", backdropFilter: "blur(12px)" }}>
        <div className="flex gap-2 px-4 sm:px-6 py-3 min-w-max">
          {loadingTypes ? (
            <div className="px-3 py-1.5 text-xs" style={{ color: "var(--muted)" }}>Loading...</div>
          ) : (
            types.map(t => (
              <button key={t.id} onClick={() => switchTab(t.slug)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-black tracking-wider rounded-lg border transition-all whitespace-nowrap"
                style={{
                  fontFamily: 'inherit',
                  background: activeTab === t.slug ? "var(--blue)" : "transparent",
                  color: activeTab === t.slug ? "#000" : "var(--muted)",
                  borderColor: activeTab === t.slug ? "var(--blue)" : "var(--border)",
                }}>
                <ActivityIcon icon={t.icon} size={13} /> {t.name}
              </button>
            ))
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        {activeType ? (
          <DynamicActivityTab key={activeType.id} type={activeType} isMember={isMember} regsLoading={regsLoading} getRegistrationForSession={getRegistrationForSession} />
        ) : !loadingTypes ? (
          <div className="text-center py-24" style={{ color: "var(--muted)" }}>
            <div className="mb-4 flex justify-center"><Microscope size={44} /></div>
            <p>Select an activity tab above.</p>
          </div>
        ) : null}
      </div>
    </>
  );
}

/* ── Search Bar ───────────────────────────────────────────────── */
type SearchResult = {
  id: string; title: string; slug: string; description: string
  cover_image_url: string; session_date: string; type_name: string | null; type_slug: string | null
}

function ActivitySearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setOpen(false); return; }
    setLoading(true);
    const handle = setTimeout(() => {
      fetch(`/api/activity-search?q=${encodeURIComponent(q)}`)
        .then(r => r.json())
        .then(d => { setResults(Array.isArray(d) ? d : []); setOpen(true); })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 300); // debounce so we don't fire a request on every keystroke
    return () => clearTimeout(handle);
  }, [query]);

  return (
    <div className="relative">
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--muted)" }} />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search any activity..."
          className="w-full pl-10 pr-9 py-2.5 rounded-xl text-sm outline-none border transition-colors"
          style={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--white)" }}
        />
        {query && (
          <button onClick={() => { setQuery(""); setResults([]); setOpen(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--muted)" }}>
            <X size={15} />
          </button>
        )}
      </div>

      {open && (
        <div className="search-dropdown absolute left-0 right-0 mt-2 rounded-xl border overflow-hidden text-left z-40 max-h-96 overflow-y-auto"
          style={{ background: "var(--bg2)", borderColor: "var(--border)" }}>
          {loading ? (
            <p className="px-4 py-3 text-sm" style={{ color: "var(--muted)" }}>Searching...</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-sm" style={{ color: "var(--muted)" }}>No activities found.</p>
          ) : (
            results.map(r => (
              <Link key={r.id} href={`/activities/${r.slug}`} onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/5"
                style={{ borderBottom: "1px solid var(--border)" }}>
                {r.cover_image_url ? (
                  <img src={r.cover_image_url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "var(--bg)" }}><Microscope size={17} /></div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: "var(--white)" }}>{r.title}</p>
                  {r.type_name && <p className="text-xs" style={{ color: "var(--muted)" }}>in {r.type_name}</p>}
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function ActivitiesPage() {
  return (
    <div className="min-h-screen relative z-10" style={{ paddingTop: "72px" }}>
      <div className="nd-activity-stage py-16 text-center border-b"
        style={{ background: "linear-gradient(180deg,var(--bg2),var(--bg))", borderColor: "var(--border)" }}>
        <div className="nd-search-block">
        <div className="reveal section-label justify-center mb-2">Explore</div>
        <h1 className="reveal text-4xl md:text-5xl font-black mb-6" style={{ fontFamily: 'inherit' }}>
          All <span style={{ color: "var(--blue)" }}>activities</span>
        </h1>
        <div className="reveal max-w-md mx-auto px-4">
          <ActivitySearchBar />
        </div>
        </div>
        <ClubOrbit />
      </div>
      <Suspense fallback={<div className="text-center py-20" style={{ color: "var(--muted)" }}>Loading...</div>}>
        <ActivitiesContent />
      </Suspense>
    </div>
  );
}
