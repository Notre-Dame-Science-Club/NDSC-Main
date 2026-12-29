"use client";
import { cardImageStyle, cardRatios, readCoverMode, storeCoverMode, type CardRatio, type CoverMode } from "@/lib/activityCover";
import { useState, useEffect, useCallback, useRef } from "react";
import { X, Plus, Check, ArrowUpRight, Pencil, Trash2, FileText, Images, CalendarClock, ClipboardCheck, Play } from "lucide-react";
import { ActivityIcon, ACTIVITY_ICON_OPTIONS } from "@/lib/activityIcons";
import "./activities.css";
import { normalizeUploadUrl } from "@/lib/uploadUrl";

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
  id: string; activity_version_id: string | null; activity_type_id: string | null;
  title: string; slug: string; session_date: string; location: string;
  description: string; cover_image_url: string; youtube_url: string;
  pdf_url: string; gallery_urls: string[]; is_published: boolean;
  is_upcoming?: boolean; registration_enabled?: boolean; registration_note?: string;
  event_dates?: string[]; image_display_mode?: string;
  reg_status?: string; reg_deadline?: string;
  notify_publicly?: boolean;
  welcome_email_enabled?: boolean; welcome_email_subject?: string; welcome_email_body?: string;
};

const S = { background: "var(--bg2)", border: "var(--border)", card: "var(--surface-deep)",
  accent: "var(--blue)", text: "var(--white)", muted: "var(--muted)", danger: "var(--danger-soft)" };

// Convert a stored UTC ISO timestamp (e.g. "2026-01-01T17:59:00.000Z") into the
// "YYYY-MM-DDTHH:mm" format a <input type="datetime-local"> needs, expressed in the
// browser's LOCAL time. Using .slice(0, 16) on the raw ISO string instead shows the
// UTC clock time as if it were local, which is why a deadline saved as 11:59 PM
// (local) was displaying as 5:59 (its UTC value) when the form reopened.
function toLocalDatetimeInputValue(isoString: string): string {
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const ICON_OPTIONS = ACTIVITY_ICON_OPTIONS;

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.8)" }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="activity-dialog w-full rounded-2xl p-6 overflow-y-auto"
        style={{ background: S.card, border: `1px solid ${S.border}` }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 style={{ fontFamily: 'inherit', color: S.accent, fontSize: 16 }}>{title}</h3>
          <button aria-label="Close" onClick={onClose} style={{ color: S.muted }} className="hover:text-white"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="block text-xs mb-1.5 font-medium" style={{ color: S.muted }}>{label}</label>
      {children}
    </div>
  );
}

const inputCls = "w-full rounded-lg px-3 py-2 text-sm outline-none focus:ring-1";
const inputStyle = { background: "var(--bg2)", border: `1px solid ${S.border}`, color: S.text } as React.CSSProperties;

/**
 * Parses a fetch Response as JSON, but fails with a readable message instead
 * of crashing when the body isn't actually JSON. That happens whenever
 * something in front of our own API routes — Vercel's platform (body-size
 * limits, rate limiting / Firewall challenges), a proxy, or a timeout —
 * returns its own HTML/plain-text error page instead of reaching our route
 * handler at all. Those responses start with "<!DOCTYPE ..." or similar, and
 * `res.json()` on them throws a raw "Unexpected token '<'" SyntaxError that's
 * meaningless to anyone looking at it. This turns that into e.g. "Request
 * failed (413 Payload Too Large): file is too large for this server" so the
 * on-screen error actually says what happened.
 */
async function parseApiResponse(res: Response): Promise<any> {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    const snippet = text.replace(/\s+/g, " ").trim().slice(0, 160);
    const reason =
      res.status === 413 ? "the file is too large for this server to accept"
      : res.status === 429 ? "too many requests right now — wait a moment and try again"
      : res.status >= 500 ? "the server hit an error"
      : "the server didn't return a usable response";
    throw new Error(
      `Request failed (${res.status} ${res.statusText || ""}): ${reason}.` +
      (snippet ? ` [${snippet}]` : "")
    );
  }
}

/**
 * Uploads straight from the browser to the Hostinger upload endpoint,
 * bypassing our own `/api/admin/upload` route entirely. That route runs as a
 * Vercel serverless function, and Vercel caps a function's request body at
 * roughly 4.5MB regardless of our own 200MB check in that route — anything
 * bigger never reaches our code, Vercel's platform returns its own error
 * page for it (the 413s this was all about). Going direct to Hostinger skips
 * that limit altogether.
 *
 * `/api/admin/upload-token` (already admin-gated) hands out the upload URL
 * and secret for exactly this. Throws on any failure so the caller can fall
 * back to the proxied route — e.g. if Hostinger's upload.php doesn't send
 * CORS headers for this origin, the browser will refuse the direct request
 * outright and we want that to fail fast rather than silently hang.
 */
async function uploadFileDirect(file: File, folder: string): Promise<string> {
  const tokenRes = await fetch("/api/admin/upload-token");
  const token = await parseApiResponse(tokenRes);
  if (!tokenRes.ok || !token.uploadUrl || !token.secret) {
    throw new Error(token.error || "Could not get an upload token");
  }

  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);

  const res = await fetch(token.uploadUrl, {
    method: "POST",
    headers: { "X-Upload-Secret": token.secret },
    body: fd,
  });
  const data = await parseApiResponse(res);
  if (!res.ok || !data.success || !data.url) {
    throw new Error(data.error || "Direct upload failed");
  }
  return normalizeUploadUrl(data.url);
}

async function uploadFile(file: File, folder: string): Promise<string> {
  // Try the direct-to-Hostinger path first so large files don't hit
  // Vercel's body-size limit. If that can't be reached for any reason
  // (CORS, network, misconfiguration), fall back to the original proxied
  // route — same behavior as before for anything under ~4.5MB.
  try {
    return await uploadFileDirect(file, folder);
  } catch (directErr) {
    console.warn("Direct upload failed, falling back to proxied upload:", directErr);
  }

  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await parseApiResponse(res);
  if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
  return data.url;
}

function TypeForm({ initial, onSave, onClose }: {
  initial?: Partial<ActivityType>; onSave: () => void; onClose: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name || "", slug: initial?.slug || "",
    icon: initial?.icon || "microscope", description: initial?.description || "",
    display_order: initial?.display_order ?? 0,
    group_by_version: initial?.group_by_version ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async () => {
    setSaving(true); setErr("");
    try {
      const method = initial?.id ? "PUT" : "POST";
      const body = initial?.id ? { id: initial.id, ...form } : form;
      const res = await fetch("/api/admin/activity-types", {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
      });
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error);
      onSave();
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  return (
    <Modal title={initial?.id ? "Edit Type" : "New Activity Type"} onClose={onClose}>
      <Field label="Name">
        <input className={inputCls} style={inputStyle}
          value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
      </Field>
      <Field label="Slug (e.g. workshops)">
        <input className={inputCls} style={inputStyle}
          value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} />
      </Field>
      <Field label="Icon">
        <div className="flex flex-wrap gap-2">
          {ICON_OPTIONS.map(ic => (
            <button key={ic} onClick={() => setForm(p => ({ ...p, icon: ic }))}
              className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ background: form.icon === ic ? "rgba(var(--blue-rgb),.19)" : S.background,
                border: `1px solid ${form.icon === ic ? S.accent : S.border}`,
                color: form.icon === ic ? S.accent : S.muted }}>
              <ActivityIcon icon={ic} size={17} />
            </button>
          ))}
        </div>
      </Field>
      <Field label="Description">
        <textarea className={inputCls} style={{ ...inputStyle, resize: "vertical" }} rows={3}
          value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
      </Field>
      <Field label="Display Order">
        <input type="number" className={inputCls} style={inputStyle}
          value={form.display_order} onChange={e => setForm(p => ({ ...p, display_order: +e.target.value }))} />
      </Field>
      <div className="mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.group_by_version}
            onChange={e => setForm(p => ({ ...p, group_by_version: e.target.checked }))} />
          <span className="text-sm" style={{ color: S.text }}>Group by version</span>
        </label>
        <p className="text-xs mt-1.5" style={{ color: S.muted }}>
          When enabled, activities are grouped by version (e.g., for podcasts). When disabled (default),
          activities are listed chronologically with version badges.
        </p>
      </div>
      {err && <p className="text-xs mb-3" style={{ color: S.danger }}>{err}</p>}
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm"
          style={{ background: S.background, border: `1px solid ${S.border}`, color: S.muted }}>Cancel</button>
        <button onClick={handleSave} disabled={saving}
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: S.accent, color: "#fff" }}>
          <Check aria-hidden="true" size={16} />{saving ? "Saving…" : "Save"}
        </button>
      </div>
    </Modal>
  );
}

function VersionForm({ typeId, initial, onSave, onClose }: {
  typeId: string; initial?: Partial<ActivityVersion>; onSave: () => void; onClose: () => void;
}) {
  const [form, setForm] = useState({
    activity_type_id: typeId,
    version_number: initial?.version_number ?? 1,
    version_label: initial?.version_label || "",
    year_start: initial?.year_start ?? new Date().getFullYear(),
    year_end: initial?.year_end ?? null as number | null,
    description: initial?.description || "",
    is_pinned: initial?.is_pinned ?? false,
    is_highlighted: initial?.is_highlighted ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async () => {
    setSaving(true); setErr("");
    try {
      const method = initial?.id ? "PUT" : "POST";
      const body = initial?.id ? { id: initial.id, ...form } : form;
      const res = await fetch("/api/admin/activity-versions", {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
      });
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error);
      onSave();
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  return (
    <Modal title={initial?.id ? "Edit Version" : "New Version"} onClose={onClose}>
      <Field label="Version Number (e.g. 2 for v2.0)">
        <input type="number" step="0.1" className={inputCls} style={inputStyle}
          value={form.version_number}
          onChange={e => setForm(p => ({ ...p, version_number: +e.target.value }))} />
      </Field>
      <Field label="Version Label (e.g. 2.0)">
        <input className={inputCls} style={inputStyle}
          value={form.version_label} onChange={e => setForm(p => ({ ...p, version_label: e.target.value }))} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Year Start">
          <input type="number" className={inputCls} style={inputStyle}
            value={form.year_start} onChange={e => setForm(p => ({ ...p, year_start: +e.target.value }))} />
        </Field>
        <Field label="Year End (optional)">
          <input type="number" className={inputCls} style={inputStyle}
            value={form.year_end ?? ""} onChange={e => setForm(p => ({ ...p, year_end: e.target.value ? +e.target.value : null }))} />
        </Field>
      </div>
      <Field label="Description">
        <textarea className={inputCls} style={{ ...inputStyle, resize: "vertical" }} rows={2}
          value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
      </Field>
      <div className="flex flex-col gap-2 mb-3">
        <label className="flex items-center gap-2 text-xs" style={{ color: S.muted }}>
          <input type="checkbox" checked={form.is_pinned}
            onChange={e => setForm(p => ({ ...p, is_pinned: e.target.checked }))} />
          Pin to top of this activity type's list (e.g. "Science Under")
        </label>
        <label className="flex items-center gap-2 text-xs" style={{ color: S.muted }}>
          <input type="checkbox" checked={form.is_highlighted}
            onChange={e => setForm(p => ({ ...p, is_highlighted: e.target.checked }))} />
          Highlighted styling on the public activities page
        </label>
      </div>
      {err && <p className="text-xs mb-3" style={{ color: S.danger }}>{err}</p>}
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm"
          style={{ background: S.background, border: `1px solid ${S.border}`, color: S.muted }}>Cancel</button>
        <button onClick={handleSave} disabled={saving}
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: S.accent, color: "#fff" }}>
          <Check aria-hidden="true" size={16} />{saving ? "Saving…" : "Save"}
        </button>
      </div>
    </Modal>
  );
}

function SessionForm({ types, typeId, versionId, versions, initial, onSave, onClose }: {
  types: ActivityType[];
  typeId: string;
  versionId?: string | null;
  versions: ActivityVersion[];
  initial?: Partial<ActivitySession>;
  onSave: (savedTypeId: string) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    activity_type_id: typeId,
    activity_version_id: (initial?.id ? initial.activity_version_id : versionId) || "",
    title: initial?.title || "",
    session_date: initial?.session_date?.slice(0, 10) || "",
    location: initial?.location || "",
    description: initial?.description || "",
    cover_image_url: initial?.cover_image_url || "",
    youtube_url: initial?.youtube_url || "",
    pdf_url: initial?.pdf_url || "",
    gallery_urls: initial?.gallery_urls || [] as string[],
    is_published: initial?.is_published ?? false,
    is_upcoming: initial?.is_upcoming ?? false,
    registration_enabled: initial?.registration_enabled ?? false,
    registration_note: initial?.registration_note || "",
    event_dates: initial?.event_dates || [] as string[],
    image_display_mode: initial?.image_display_mode || "cover",
    reg_status: initial?.reg_status || "",
    reg_deadline: initial?.reg_deadline ? toLocalDatetimeInputValue(initial.reg_deadline) : "",
    notify_publicly: initial?.notify_publicly ?? false,
    welcome_email_enabled: initial?.welcome_email_enabled ?? false,
    welcome_email_subject: initial?.welcome_email_subject || "",
    welcome_email_body: initial?.welcome_email_body || "",
  });
  const coverMode = readCoverMode(form.image_display_mode);
  // A session keeps its ID and public slug when it changes type. Versions
  // belong to a single type, so never offer a previous type's versions.
  const [destination, setDestination] = useState<{
    typeId: string; versions: ActivityVersion[]; failed: boolean;
  } | null>(null);
  const selectedTypeId = form.activity_type_id;
  useEffect(() => {
    if (selectedTypeId === typeId) return;
    const controller = new AbortController();
    fetch(`/api/admin/activity-versions?type_id=${encodeURIComponent(selectedTypeId)}`, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error();
        const rows = await res.json();
        if (!Array.isArray(rows)) throw new Error();
        if (!controller.signal.aborted) {
          setDestination({ typeId: selectedTypeId, versions: rows, failed: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDestination({ typeId: selectedTypeId, versions: [], failed: true });
        }
      });
    return () => controller.abort();
  }, [selectedTypeId, typeId]);
  const moving = selectedTypeId !== typeId;
  const availableVersions = !moving ? versions
    : destination?.typeId === selectedTypeId ? destination.versions : [];
  const pendingVersions = moving && (!destination || destination.typeId !== selectedTypeId || destination.failed);

  const [newEventDate, setNewEventDate] = useState("");
  const [uploading, setUploading] = useState("");
  const [galleryProgress, setGalleryProgress] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, field: string, folder: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(field);
    try {
      const url = await uploadFile(file, folder);
      setForm(p => ({ ...p, [field]: url }));
    } catch (ex: any) { setErr(ex.message); }
    setUploading("");
  };

  const handleGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    e.target.value = "";
    setUploading("gallery");
    setErr("");
    // Keep the selection order and retain successful photos if a later upload fails.
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setGalleryProgress((i + 1) + " / " + files.length);
      try {
        const url = await uploadFile(file, "gallery");
        setForm(p => p.gallery_urls.includes(url) ? p : { ...p, gallery_urls: [...p.gallery_urls, url] });
      } catch {
        failed.push(file.name);
      }
    }
    if (failed.length) setErr("Could not upload " + failed.join(", ") + ". Select just those files again.");
    setUploading("");
    setGalleryProgress("");
  };

  const handleSave = async () => {
    setSaving(true); setErr("");
    try {
      const payload: any = {
        activity_type_id: form.activity_type_id,
        title: form.title,
        session_date: form.session_date || null,
        location: form.location,
        description: form.description,
        cover_image_url: form.cover_image_url,
        youtube_url: form.youtube_url,
        pdf_url: form.pdf_url,
        gallery_urls: form.gallery_urls,
        is_published: form.is_published,
        is_upcoming: form.is_upcoming,
        registration_enabled: form.is_upcoming ? form.registration_enabled : false,
        registration_note: form.registration_note,
        event_dates: form.event_dates,
        image_display_mode: form.image_display_mode,
        reg_status: form.reg_status || null,
        reg_deadline: form.reg_deadline ? new Date(form.reg_deadline).toISOString() : null,
        notify_publicly: form.is_published ? form.notify_publicly : false,
        welcome_email_enabled: form.registration_enabled ? form.welcome_email_enabled : false,
        welcome_email_subject: form.welcome_email_subject,
        welcome_email_body: form.welcome_email_body,
      };
      // An explicitly cleared version is a standalone session, including on edit.
      if (form.activity_version_id || initial?.id) payload.activity_version_id = form.activity_version_id || null;
      if (initial?.id) payload.id = initial.id;

      const method = initial?.id ? "PUT" : "POST";
      const res = await fetch("/api/admin/activity-sessions", {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error);
      onSave(selectedTypeId);
    } catch (e: any) { setErr(e.message); }
    setSaving(false);
  };

  return (
    <Modal title={initial?.id ? "Edit Session" : "New Session"} onClose={onClose}>
      <Field label="Title">
        <input className={inputCls} style={inputStyle}
          value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
      </Field>

      {initial?.id && (
        <Field label="Activity type">
          <select aria-label="Activity type" className={inputCls} style={inputStyle}
            value={selectedTypeId} disabled={saving || !!uploading}
            onChange={e => {
              const nextType = e.target.value;
              setDestination(null);
              setForm(p => ({
                ...p, activity_type_id: nextType,
                activity_version_id: nextType === typeId ? initial.activity_version_id || "" : "",
              }));
            }}>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          {moving && <p className="text-xs mt-2" role="status" style={{ color: pendingVersions && destination?.failed ? S.danger : S.muted }}>
            {pendingVersions
              ? destination?.failed ? "Could not load versions. Select the original type and try again." : "Loading versions…"
              : "Saving moves this session and its gallery to the new type. Its link stays the same."}
          </p>}
        </Field>
      )}

      <Field label="Version (optional — leave blank if no version)">
        <select className={inputCls} style={inputStyle} disabled={pendingVersions}
          value={form.activity_version_id}
          onChange={e => setForm(p => ({ ...p, activity_version_id: e.target.value }))}>
          <option value="">— No version (direct session) —</option>
          {availableVersions.map(v => (
            <option key={v.id} value={v.id}>
              v{v.version_number} — {v.version_label || `Version ${v.version_number}`}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date (single-day events)">
          <input type="date" className={inputCls} style={inputStyle}
            value={form.session_date} onChange={e => setForm(p => ({ ...p, session_date: e.target.value }))} />
        </Field>
        <Field label="Location">
          <input className={inputCls} style={inputStyle}
            value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
        </Field>
      </div>

      <Field label="Multi-day event dates (optional — e.g. a 3-day fest)">
        <div className="flex gap-2 mb-2">
          <input type="date" className={inputCls} style={inputStyle} value={newEventDate}
            onChange={e => setNewEventDate(e.target.value)} />
          <button onClick={() => {
            if (newEventDate && !form.event_dates.includes(newEventDate)) {
              setForm(p => ({ ...p, event_dates: [...p.event_dates, newEventDate].sort() }));
              setNewEventDate("");
            }
          }} className="px-3 py-1.5 rounded text-xs font-semibold" style={{ background: S.accent, color: "#fff" }}>
            + Add day
          </button>
        </div>
        {form.event_dates.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {form.event_dates.map(d => (
              <span key={d} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs"
                style={{ background: "rgba(var(--blue-rgb), 0.08)", color: S.accent }}>
                {new Date(d).toLocaleDateString("en-BD", { month: "short", day: "numeric" })}
                <button onClick={() => setForm(p => ({ ...p, event_dates: p.event_dates.filter(x => x !== d) }))}><X size={12} /></button>
              </span>
            ))}
          </div>
        )}
        <p className="text-xs mt-1" style={{ color: S.muted }}>
          If set, this overrides the single date above for schedule display and for deciding when the event has "happened".
        </p>
      </Field>

      <Field label="Description">
        <textarea className={inputCls} style={{ ...inputStyle, resize: "vertical" }} rows={3}
          value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
      </Field>

      <Field label="Cover Image">
        <div className="flex gap-2 items-center">
          <input type="file" disabled={saving || !!uploading} accept="image/*" onChange={e => handleFile(e, "cover_image_url", "covers")}
            className="text-xs" style={{ color: S.muted }} />
          {uploading === "cover_image_url" && <span className="text-xs" style={{ color: S.accent }}>Uploading…</span>}
        </div>
        <div className="mt-2">
          <label htmlFor="card-ratio" className="text-xs block mb-1">Activities list · cover ratio</label>
          <select id="card-ratio" className={inputCls} style={inputStyle} value={coverMode.card}
            onChange={e => {
              const mode = storeCoverMode(coverMode.detail, e.target.value as CardRatio);
              setForm(p => ({ ...p, image_display_mode: mode }));
            }}>
            {Object.entries(cardRatios).map(([key, option]) =>
              <option key={key} value={key}>{option.label}</option>)}
          </select>
          {form.cover_image_url && (
            <figure className="my-3 mx-auto" style={{ maxWidth: 340 }}>
              <img src={form.cover_image_url} alt="cover" style={cardImageStyle(form.image_display_mode)} />
              <figcaption className="mt-2 text-xs text-center" style={{ color: S.muted }}>
                Card preview · {cardRatios[coverMode.card].fit === 'cover' ? "Cropped to center" : "Full image"}
              </figcaption>
            </figure>
          )}
          <label htmlFor="detail-ratio" className="text-xs block mt-3 mb-1">Activity detail page · image display</label>
          <select id="detail-ratio" className={inputCls} style={inputStyle} value={coverMode.detail}
            onChange={e => {
              const mode = storeCoverMode(e.target.value as CoverMode, coverMode.card);
              setForm(p => ({ ...p, image_display_mode: mode }));
            }}>
            <option value="cover">Cover (fixed box, default — events)</option>
            <option value="native">Native ratio (statement sites / posters / A4 docs)</option>
          </select>
        </div>
      </Field>

      <Field label="YouTube URL">
        <input className={inputCls} style={inputStyle} placeholder="https://youtube.com/watch?v=..."
          value={form.youtube_url} onChange={e => setForm(p => ({ ...p, youtube_url: e.target.value }))} />
      </Field>

      <Field label="PDF">
        <div className="flex gap-2 items-center">
          {form.pdf_url && <a href={form.pdf_url} target="_blank" className="text-xs underline" style={{ color: S.accent }}>View PDF</a>}
          <input type="file" disabled={saving || !!uploading} accept=".pdf" onChange={e => handleFile(e, "pdf_url", "pdfs")}
            className="text-xs" style={{ color: S.muted }} />
          {uploading === "pdf_url" && <span className="text-xs" style={{ color: S.accent }}>Uploading…</span>}
        </div>
      </Field>

      <Field label="Gallery Images">
        <input type="file" disabled={saving || !!uploading} accept="image/*" multiple onChange={handleGallery}
          className="text-xs" style={{ color: S.muted }} />
        {uploading === "gallery" && <span className="text-xs ml-2" style={{ color: S.accent }}>Uploading…</span>}
        {form.gallery_urls.length > 0 && (
          <div className="activity-thumbnails">
            {form.gallery_urls.map((url, i) => (
              <div key={i} className="relative">
                <img src={url} className="h-14 w-20 object-cover rounded" alt="" />
                <button aria-label={"Remove photo " + (i+1)} onClick={() => setForm(p => ({ ...p, gallery_urls: p.gallery_urls.filter((_, j) => j !== i) }))}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ background: S.danger, color: "#fff" }}><X size={10} /></button>
              </div>
            ))}
          </div>
        )}
      </Field>

      <Field label="">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.is_published}
            onChange={e => setForm(p => ({
              ...p,
              is_published: e.target.checked,
              // Notifying publicly about an unpublished event makes no sense
              // (the link it points to wouldn't be visible yet), so turning
              // "published" off turns this back off too.
              notify_publicly: e.target.checked ? p.notify_publicly : false,
            }))} />
          <span className="text-sm" style={{ color: S.text }}>Published (visible on website)</span>
        </label>
      </Field>

      {form.is_published && (
        <div className="rounded-lg p-3 mb-3" style={{ background: "rgba(var(--blue-rgb), 0.04)", border: `1px solid ${S.border}` }}>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.notify_publicly}
              onChange={e => setForm(p => ({ ...p, notify_publicly: e.target.checked }))} />
            <span className="text-sm font-medium" style={{ color: S.accent }}>Notify publicly (pop up on the site for every visitor)</span>
          </label>
          <p className="text-xs mt-1.5" style={{ color: S.muted }}>
            Shows a small popup to visitors when they arrive on the site — cover image, title, a short
            blurb from the description above, when it happens, and whether registration is currently
            open. It keeps showing until you turn this back off or the event's date passes.
          </p>
        </div>
      )}

      <Field label="">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.is_upcoming}
            onChange={e => setForm(p => ({ ...p, is_upcoming: e.target.checked, registration_enabled: e.target.checked ? p.registration_enabled : false }))} />
          <span className="text-sm" style={{ color: S.text }}>This is an upcoming event (not yet happened)</span>
        </label>
      </Field>

      <div className="rounded-lg p-3 mb-3" style={{ background: "rgba(var(--blue-rgb), 0.04)", border: `1px solid ${S.border}` }}>
        <label className="flex items-center gap-2 cursor-pointer mb-2">
          <input type="checkbox" checked={form.registration_enabled}
            onChange={e => setForm(p => ({
              ...p,
              registration_enabled: e.target.checked,
              // Registration only ever shows publicly on upcoming events, so
              // turning this on also turns "upcoming" on — previously these
              // had to be checked in the right order or registration would
              // silently save as off with no indication why.
              is_upcoming: e.target.checked ? true : p.is_upcoming,
            }))} />
          <span className="text-sm font-medium" style={{ color: S.accent }}>Enable online registration for this event</span>
        </label>
        <p className="text-xs mb-2" style={{ color: S.muted }}>
          Registration only appears on the public site while this event is marked "upcoming" below —
          checking this box marks it upcoming automatically. If you later uncheck "upcoming" (e.g. once
          the event has happened), registration turns off with it.
        </p>
        {form.registration_enabled && (
          <>
            <Field label="Registration note (shown publicly, optional)">
              <input className={inputCls} style={inputStyle} placeholder="e.g. Registration closes June 30"
                value={form.registration_note} onChange={e => setForm(p => ({ ...p, registration_note: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status (shown on the user dashboard)">
                <input className={inputCls} style={inputStyle} placeholder="e.g. Open, Closed, Judging, Results Out"
                  value={form.reg_status} onChange={e => setForm(p => ({ ...p, reg_status: e.target.value }))} />
              </Field>
              <Field label="Deadline (shown on the user dashboard)">
                <input type="datetime-local" className={inputCls} style={inputStyle}
                  value={form.reg_deadline} onChange={e => setForm(p => ({ ...p, reg_deadline: e.target.value }))} />
              </Field>
            </div>
          </>
        )}
      </div>

      {!form.is_upcoming && form.registration_enabled && (
        <p className="text-xs mb-3" style={{ color: S.danger }}>
          "Upcoming event" is off — registration will save as disabled. Check "This is an upcoming event" below to keep it on.
        </p>
      )}

      {form.registration_enabled && (
        <div className="rounded-lg p-3 mb-3" style={{ background: "rgba(var(--blue-rgb), 0.04)", border: `1px solid ${S.border}` }}>
          <label className="flex items-center gap-2 cursor-pointer mb-2">
            <input type="checkbox" checked={form.welcome_email_enabled}
              onChange={e => setForm(p => ({ ...p, welcome_email_enabled: e.target.checked }))} />
            <span className="text-sm font-medium" style={{ color: S.accent }}>Send a welcome email on registration</span>
          </label>
          <p className="text-xs mb-2" style={{ color: S.muted }}>
            Sent once, right when someone's registration is complete. Placeholders:{' '}
            <code>{'{{full_name}}'}</code> <code>{'{{email}}'}</code> <code>{'{{event_name}}'}</code>{' '}
            <code>{'{{college}}'}</code>
          </p>
          {form.welcome_email_enabled && (
            <>
              <Field label="Subject">
                <input className={inputCls} style={inputStyle} placeholder="You're registered — {{event_name}}"
                  value={form.welcome_email_subject} onChange={e => setForm(p => ({ ...p, welcome_email_subject: e.target.value }))} />
              </Field>
              <Field label="Body">
                <textarea rows={5} className={inputCls + " resize-none"} style={inputStyle}
                  placeholder={"Hi {{full_name}},\n\nWelcome! Your registration for {{event_name}} is confirmed.\n\nSee you there!"}
                  value={form.welcome_email_body} onChange={e => setForm(p => ({ ...p, welcome_email_body: e.target.value }))} />
              </Field>
            </>
          )}
        </div>
      )}

      {err && <p className="text-xs mb-3" style={{ color: S.danger }}>{err}</p>}
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm"
          style={{ background: S.background, border: `1px solid ${S.border}`, color: S.muted }}>Cancel</button>
        <button onClick={handleSave} disabled={saving || !!uploading || pendingVersions}
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{ background: S.accent, color: "#fff" }}>
          <Check aria-hidden="true" size={16} />{saving ? "Saving…" : "Save Session"}
        </button>
      </div>
    </Modal>
  );
}

export default function ActivitiesAdminPage() {
  const [types, setTypes] = useState<ActivityType[]>([]);
  const [versions, setVersions] = useState<ActivityVersion[]>([]);
  const [sessions, setSessions] = useState<ActivitySession[]>([]);

  const activeType = useRef<string | null>(null);
  const [selType, setSelType] = useState<ActivityType | null>(null);
  const [selVersion, setSelVersion] = useState<ActivityVersion | null>(null);

  const [modal, setModal] = useState<"type" | "version" | "session" | null>(null);
  const [editing, setEditing] = useState<any>(null);

  const loadTypes = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/activity-types");
      const data = await res.json();
      setTypes(Array.isArray(data) ? data : []);
    } catch { setTypes([]); }
  }, []);

  const loadVersions = useCallback(async (typeId: string) => {
    try {
      const res = await fetch(`/api/admin/activity-versions?type_id=${typeId}`);
      const data = await res.json();
      if (activeType.current === typeId) setVersions(Array.isArray(data) ? data : []);
    } catch { if (activeType.current === typeId) setVersions([]); }
  }, []);

  const loadSessions = useCallback(async (typeId: string) => {
    try {
      const res = await fetch(`/api/admin/activity-sessions?type_id=${typeId}`);
      const data = await res.json();
      if (activeType.current === typeId) setSessions(Array.isArray(data) ? data : []);
    } catch { if (activeType.current === typeId) setSessions([]); }
  }, []);

  useEffect(() => { loadTypes(); }, [loadTypes]);

  const selectType = (t: ActivityType) => {
    if (activeType.current !== t.id) { setVersions([]); setSessions([]); }
    activeType.current = t.id;
    setSelType(t);
    setSelVersion(null);
    loadVersions(t.id);
    loadSessions(t.id);
  };

  const del = async (endpoint: string, id: string, reload: () => void) => {
    if (!confirm("Delete this item?")) return;
    await fetch(endpoint, { method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }) });
    reload();
  };

  return (
    <div className="activity-admin" style={{ color: S.text }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily: 'inherit', color: S.accent, fontSize: 20 }}>Activities</h1>
          <p className="text-xs mt-0.5" style={{ color: S.muted }}>Type → Version (optional) → Session</p>
        </div>
      </div>

      <div className="activity-workspace">
      <div className="activity-columns">

        {/* COLUMN 1: Types */}
        <div className="rounded-xl p-4" style={{ background: S.card, border: `1px solid ${S.border}` }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm" style={{ color: S.text }}>Activity Types</h2>
            <button className="desk-primary" onClick={() => { setEditing(null); setModal("type"); }}><Plus aria-hidden="true" size={16} strokeWidth={2.3} /><span>New</span></button>
          </div>
          <div className="space-y-2">
            {types.map(t => (
              <div key={t.id} data-current={selType?.id === t.id}
                className="rounded-lg p-3 cursor-pointer flex items-center gap-3"
                style={{ background: selType?.id === t.id ? "rgba(var(--blue-rgb),.11)" : S.background,
                  border: `1px solid ${selType?.id === t.id ? S.accent : S.border}` }}
                onClick={() => selectType(t)}>
                <ActivityIcon icon={t.icon} size={20} style={{ color: S.accent }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.name}</p>
                  <p className="text-xs truncate" style={{ color: S.muted }}>/{t.slug}</p>
                </div>
                <div className="flex gap-1">
                  <button aria-label={"Edit " + t.name} onClick={e => { e.stopPropagation(); setEditing(t); setModal("type"); }}><Pencil size={14} /></button>
                  <button aria-label={"Delete " + t.name}
                    onClick={e => { e.stopPropagation(); del("/api/admin/activity-types", t.id, loadTypes); }}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            {types.length === 0 && <p className="text-xs py-4 text-center" style={{ color: S.muted }}>No types yet</p>}
          </div>
        </div>

        {/* COLUMN 2: Versions */}
        <div className="rounded-xl p-4" style={{ background: S.card, border: `1px solid ${S.border}` }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm" style={{ color: S.text }}>
              {selType ? `${selType.name} — Versions` : "Versions"}
            </h2>
            {selType && (
              <button className="desk-primary" onClick={() => { setEditing(null); setModal("version"); }}><Plus aria-hidden="true" size={16} strokeWidth={2.3} /><span>New</span></button>
            )}
          </div>
          {!selType && <p className="text-xs py-4 text-center" style={{ color: S.muted }}>← Select a type</p>}
          <div className="space-y-2">
            {versions.map(v => (
              <div key={v.id} data-current={selVersion?.id === v.id}
                className="rounded-lg p-3 cursor-pointer flex items-center gap-3"
                style={{ background: selVersion?.id === v.id ? "rgba(var(--blue-rgb),.11)" : S.background,
                  border: `1px solid ${selVersion?.id === v.id ? S.accent : S.border}` }}
                onClick={() => setSelVersion(v)}>
                <div className="text-center min-w-[40px] rounded-lg py-1"
                  style={{ background: "rgba(var(--blue-rgb),.13)", color: S.accent, fontSize: 12, fontWeight: 700 }}>
                  v{v.version_number}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{v.version_label || `Version ${v.version_number}`}</p>
                  <p className="text-xs" style={{ color: S.muted }}>
                    {v.year_start}{v.year_end ? ` – ${v.year_end}` : " – present"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button aria-label={"Edit " + v.version_label} onClick={e => { e.stopPropagation(); setEditing(v); setModal("version"); }}><Pencil size={14} /></button>
                  <button aria-label={"Delete " + v.version_label}
                    onClick={e => { e.stopPropagation(); del("/api/admin/activity-versions", v.id, () => selType && loadVersions(selType.id)); }}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            {selType && versions.length === 0 && (
              <p className="text-xs py-4 text-center" style={{ color: S.muted }}>No versions yet — sessions can still be added directly</p>
            )}
          </div>
        </div>

        {/* COLUMN 3: Sessions */}
        <div className="rounded-xl p-4" style={{ background: S.card, border: `1px solid ${S.border}` }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-sm" style={{ color: S.text }}>
              {selType ? `${selType.name} — Sessions` : "Sessions"}
            </h2>
            {selType && (
              <button className="desk-primary" onClick={() => { setEditing(null); setModal("session"); }}><Plus aria-hidden="true" size={16} strokeWidth={2.3} /><span>New</span></button>
            )}
          </div>
          {!selType && <p className="text-xs py-4 text-center" style={{ color: S.muted }}>← Select a type</p>}
          <div className="space-y-2">
            {sessions.map(s => (
              <div key={s.id} className="session-entry rounded-lg p-3"
                style={{ background: S.background, border: `1px solid ${S.border}` }}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{s.title}</p>
                    <p className="text-xs mt-0.5" style={{ color: S.muted }}>
                      {s.session_date ? new Date(s.session_date).toLocaleDateString("en-BD") : "No date"}
                      {s.location && ` · ${s.location}`}
                    </p>
                    <div className="flex gap-1.5 mt-1.5 flex-wrap">
                      {s.activity_version_id && (
                        <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "rgba(var(--blue-rgb),.14)", color: S.accent }}>
                          {versions.find(v => v.id === s.activity_version_id)?.version_label || "v" + (versions.find(v => v.id === s.activity_version_id)?.version_number ?? "?")}
                        </span>
                      )}
                      {s.youtube_url && <span className="text-xs px-1.5 py-0.5 rounded inline-flex items-center gap-1" style={{ background: "rgba(var(--danger-rgb), 0.13)", color: "var(--danger)" }}><Play size={10} fill="currentColor" /> YT</span>}
                      {s.pdf_url && <span className="text-xs px-1.5 py-0.5 rounded inline-flex items-center gap-1" style={{ background: "rgba(var(--warning-rgb), 0.13)", color: "var(--warning)" }}><FileText size={10} /> PDF</span>}
                      {s.gallery_urls?.length > 0 && <span className="text-xs px-1.5 py-0.5 rounded inline-flex items-center gap-1" style={{ background: "rgba(var(--success-rgb), 0.13)", color: "var(--success)" }}><Images size={10} /> {s.gallery_urls.length}</span>}
                      <span className="text-xs px-1.5 py-0.5 rounded"
                        style={{ background: s.is_published ? "rgba(var(--blue-rgb), 0.13)" : "rgba(var(--muted-rgb), 0.13)",
                          color: s.is_published ? S.accent : S.muted }}>
                        {s.is_published ? "Live" : "Draft"}
                      </span>
                      {s.is_upcoming && (
                        <span className="text-xs px-1.5 py-0.5 rounded inline-flex items-center gap-1" style={{ background: "rgba(var(--warning-rgb), 0.13)", color: "var(--warning)" }}><CalendarClock size={10} /> Upcoming</span>
                      )}
                      {s.registration_enabled && (
                        <span className="text-xs px-1.5 py-0.5 rounded inline-flex items-center gap-1" style={{ background: "rgba(var(--success-rgb), 0.13)", color: "var(--success)" }}><ClipboardCheck size={10} /> Registration ON</span>
                      )}
                    </div>
                    <a href={`/admin/activity-registration/${s.id}`}
                      className="mt-2" style={{ color: S.accent }}>
                      Manage<ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </div>
                  <div className="flex gap-1">
                    <button aria-label={"Edit " + s.title} onClick={() => { setEditing(s); setModal("session"); }}><Pencil size={14} /></button>
                    <button aria-label={"Delete " + s.title}
                      onClick={() => del("/api/admin/activity-sessions", s.id, () => selType && loadSessions(selType.id))}><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
            {selType && sessions.length === 0 && (
              <p className="text-xs py-4 text-center" style={{ color: S.muted }}>No sessions yet</p>
            )}
          </div>
        </div>
      </div>

      </div>

      {/* Modals */}
      {modal === "type" && (
        <TypeForm initial={editing}
          onSave={() => { setModal(null); loadTypes(); }}
          onClose={() => setModal(null)} />
      )}
      {modal === "version" && selType && (
        <VersionForm typeId={selType.id} initial={editing}
          onSave={() => { setModal(null); loadVersions(selType.id); }}
          onClose={() => setModal(null)} />
      )}
      {modal === "session" && selType && (
        <SessionForm
          types={types}
          typeId={selType.id}
          versionId={selVersion?.id || null}
          versions={versions}
          initial={editing}
          onSave={savedTypeId => {
            setModal(null);
            const target = types.find(t => t.id === savedTypeId);
            if (target && target.id !== selType.id) selectType(target);
            else loadSessions(selType.id);
          }}
          onClose={() => setModal(null)} />
      )}
    </div>
  );
}
