// Shared types + helpers for the unified flowchart form system.
//
// The system has two tables:
//
//   form_graphs — one per "form owner" (an activity session, an olympiad, or
//                 a freestanding global config). Holds graph-level settings
//                 (anti-cheat mode, default timer, default appearance).
//
//   form_nodes  — one per form in the graph. Tree via parent_id. A node is
//                 a single form (think one Google Forms "page"): it has
//                 fields, appearance, and behavior (team, payment, schedule).
//
// The public FormRunner walks the tree: render the root, on submit show
// children, click one to enter it, etc. Admin's React Flow canvas in
// /admin/form-builder/[graphId] edits this same shape (positions on the
// canvas live in `position`, free-form x/y).
//
// We reuse lib/formBlocks.ts for the field model. The only new shape here
// is the graph/node container.

import type { FormBlock } from './formBlocks'

export type OwnerKind = 'activity' | 'olympiad'

/** Anti-cheat modes for the public runner. v1 only has 'timer_no_copy'. */
export type AntiCheatMode = 'none' | 'timer_no_copy'

/** "Quick-start" templates. The starter node is auto-created; presets are
 *  one-click inserts from the diagram toolbar. `blank` = empty form. */
export type FormNodeKind =
  | 'starter'
  | 'blank'
  | 'preset_common_details'
  | 'preset_olympiad_questions'
  | 'preset_team_info'

/** Per-node appearance — same shape as the legacy form_configs appearance
 *  columns (title, subtitle, cover, theme, font, cover_aspect_ratio, bg
 *  color/image, contact_persons). Lives per-node so a registration can have
 *  different styling per page (e.g. a "Thank you" page with celebration
 *  colors). All optional — the runner falls back to the graph-level
 *  default_appearance and then to the site default. */
export type FormNodeAppearance = {
  title?: string
  subtitle?: string
  cover_photo_url?: string
  bg_theme?: string
  bg_color?: string
  bg_image_url?: string
  font_family?: string
  cover_aspect_ratio?: string
  // Percentage width (10-100) the cover image renders at, centered within
  // the form card. Defaults to 100 (full-bleed, edge to edge — the
  // previous, only, behavior) when unset.
  cover_width_pct?: number
  contact_persons?: any
  // Heading shown above the list of child-form cards when this node has
  // children. Falls back to "CONTINUE TO" / "CHOOSE ONE" in the runner
  // when empty. Set per parent node so each form can use its own wording
  // (e.g. "CHOOSE SEGMENT", "PICK YOUR TRACK", "আপনার সেগমেন্ট বাছাই করুন").
  children_heading?: string
  // Explicitly hides the children-picker heading entirely — distinct from
  // leaving children_heading blank, which falls back to the hardcoded
  // default text above. Without this there was no way to show nothing.
  hide_children_heading?: boolean
  // When set, the runner ignores this node's own title/subtitle/
  // cover_photo_url and shows the parent event/olympiad's own title,
  // description, and cover image instead — so the starter form's banner
  // always matches the event page without the admin copy-pasting it in
  // twice. Mirrors the legacy form_configs auto_pull_title/description/
  // cover columns (see app/admin/forms/page.tsx) that this per-node
  // appearance shape didn't carry over when it replaced that system.
  auto_pull_title?: boolean
  auto_pull_description?: boolean
  auto_pull_cover?: boolean
}

/** Per-node behavior — encapsulates the things that used to live as
 *  top-level columns on activity_reg_categories and olympiads. Everything
 *  is optional; an empty object means "no special behavior". */
export type FormNodeBehavior = {
  /** Segment group this node (and, by inheritance, its subtree) belongs to. */
  segment_group_id?: string | null
  // For activity registration nodes:
  require_team?: {
    min?: number
    max?: number
    optional?: boolean
    fields?: any[]        // team_member_fields, same shape as old form_configs
    password_required?: boolean
    // Format-validation overrides for the 4 fixed per-member identity
    // inputs (full name/phone/email/college roll) — same FieldValidation
    // shape as any other field (lib/formBlocks.ts). When set for
    // college_roll specifically, fully replaces the NDC-conditional
    // 8-digit default in lib/validation.ts (including disabling it).
    member_field_validation?: {
      full_name?: import('./formBlocks').FieldValidation
      phone?: import('./formBlocks').FieldValidation
      email?: import('./formBlocks').FieldValidation
      college_roll?: import('./formBlocks').FieldValidation
    }
  }
  requires_payment?: {
    amount: number
    label?: string
  }
  // Submission: a lightweight mini-form that opens LATER (separate from olympiad).
  // E.g. "Tech" lets you register now, but video-link upload opens 5 days from now.
  // Has its own schedule (opens_at/closes_at), never touches olympiads table.
  submission?: {
    enabled: boolean
    title?: string
    opens_at?: string | null       // ISO timestamp
    closes_at?: string | null      // ISO timestamp
    fields: Array<{
      id: string
      title: string
      description?: string
      field_type: 'text' | 'textarea' | 'file'
      required: boolean
      file_types?: string[]
      max_file_size_mb?: number
      max_files?: number
    }>
    who: 'leader' | 'any_member'
  }
  // Olympiad: real scheduled exam (MCQ, timer, subjects, relay).
  // Points to an olympiad row that already exists. Admin explicitly creates
  // the olympiad separately and links it here.
  linked_olympiad_id?: string | null
  schedule?: { date?: string; time?: string; room?: string }
  project_name?: { enabled: boolean; label?: string }
  // For olympiad question nodes:
  timer_override_minutes?: number
  // Display:
  show_progress_bar?: boolean
  hide_next_button?: boolean
  // Root-node-only setting (meaningless anywhere else in the tree): when
  // true, a person may hold only ONE registration for this whole activity,
  // full stop — reaching any segment's terminal blocks every other
  // segment's terminal too, instead of each terminal being its own
  // independent slot (see inSameSegment() in the submit route). Also
  // tells the public-facing "Register for another segment" links
  // (RegistrationCTA, the activity dashboard, the register page's
  // duplicate-registration screen) to stop offering that path.
  disable_multi_segment_enroll?: boolean
  // Terminal-node-only setting (activities only): when true, the same person
  // may complete THIS terminal as many times as they like — every finished
  // path becomes its own registration row. Skips the "one person, one
  // registration per terminal" duplicate checks in the submit route and
  // exempts the registration's slots from the unique indexes (db/44).
  // Meant for open-ended submissions such as "send in your articles/photos".
  allow_multiple_entries?: boolean
  // ROOT-node-only (activities): what this form is for — see lib/entryMode.ts.
  // 'submission' = people send in work: public pages say "Submit" instead of
  // "Register", and every terminal accepts unlimited entries per person.
  // Unset / 'registration' = the original event-signup behaviour.
  flow_mode?: 'registration' | 'submission'
  // Free-form bag for admin extensions:
  [k: string]: any
}

/** Graph-level settings. `default_appearance` is what nodes inherit when
 *  their own appearance is empty; `anti_cheat` controls whether the runner
 *  wraps the page in <AntiCheatProvider />. */
export type FormGraphSettings = {
  anti_cheat?: AntiCheatMode
  timer_minutes?: number        // default timer for olympiad question nodes
  default_appearance?: FormNodeAppearance
  /** Segment groups (activities only): a person may hold a complete registration in at most one terminal per group. */
  segment_groups?: Array<{ id: string; name: string; description?: string }>
  [k: string]: any
}

export type FormGraph = {
  id: string
  owner_kind: OwnerKind
  owner_id: string
  root_node_id: string | null
  title: string
  settings: FormGraphSettings
  created_at?: string
  updated_at?: string
}

export type FormNode = {
  id: string
  graph_id: string
  parent_id: string | null
  position: { x: number; y: number }
  label: string
  kind: FormNodeKind
  enabled: boolean
  is_terminal: boolean
  fields: FormBlock[]
  appearance: FormNodeAppearance
  behavior: FormNodeBehavior
  display_order: number
  created_at?: string
  updated_at?: string
}

/** DB column set we accept/emit for form_nodes. Anything else is dropped
 *  (we use `position`, `fields`, `appearance`, `behavior` as JSONB; no
 *  schema shape for them in this validator — they pass through). */
export const FORM_NODE_COLUMNS = [
  'id', 'graph_id', 'parent_id', 'position', 'label', 'kind',
  'enabled', 'is_terminal', 'fields', 'appearance', 'behavior', 'display_order',
  'created_at', 'updated_at',
] as const

export const FORM_GRAPH_COLUMNS = [
  'id', 'owner_kind', 'owner_id', 'root_node_id', 'title', 'settings',
  'created_at', 'updated_at',
] as const

/** Strip unknown keys, fill defaults. */
export function packFormNodeBody(body: Record<string, any>) {
  const out: Record<string, any> = {}
  for (const col of FORM_NODE_COLUMNS) {
    if (body[col] !== undefined) out[col] = body[col]
  }
  if (typeof out.position !== 'object' || out.position === null) out.position = { x: 0, y: 0 }
  if (!Array.isArray(out.fields)) out.fields = []
  if (typeof out.appearance !== 'object' || out.appearance === null) out.appearance = {}
  if (typeof out.behavior !== 'object' || out.behavior === null) out.behavior = {}
  if (typeof out.label !== 'string') out.label = 'Untitled form'
  if (typeof out.kind !== 'string') out.kind = 'blank'
  if (typeof out.enabled !== 'boolean') out.enabled = true
  if (typeof out.is_terminal !== 'boolean') out.is_terminal = false
  if (typeof out.display_order !== 'number') out.display_order = 0
  return out
}

/** PARTIAL update: emits only the columns actually present in the body, with
 *  light type validation. Use for PUT/PATCH. `packFormNodeBody` fills
 *  defaults for missing keys and is for INSERTS only (see B1). */
export function packFormNodeUpdate(body: Record<string, any>) {
  const out: Record<string, any> = {}
  for (const col of FORM_NODE_COLUMNS) {
    if (body[col] === undefined) continue
    const v = body[col]
    switch (col) {
      case 'position': case 'appearance': case 'behavior':
        if (typeof v === 'object' && v !== null && !Array.isArray(v)) out[col] = v
        break
      case 'fields':
        if (Array.isArray(v)) out[col] = v
        break
      case 'label': case 'kind':
        if (typeof v === 'string') out[col] = v
        break
      case 'enabled': case 'is_terminal':
        if (typeof v === 'boolean') out[col] = v
        break
      case 'display_order':
        if (typeof v === 'number' && Number.isFinite(v)) out[col] = v
        break
      default:
        out[col] = v
    }
  }
  return out
}

/** PARTIAL update for form_graphs; never resets title/settings when absent. */
export function packFormGraphUpdate(body: Record<string, any>) {
  const out: Record<string, any> = {}
  for (const col of FORM_GRAPH_COLUMNS) {
    if (body[col] === undefined) continue
    const v = body[col]
    if (col === 'settings') { if (typeof v === 'object' && v !== null && !Array.isArray(v)) out[col] = v }
    else if (col === 'title') { if (typeof v === 'string') out[col] = v }
    else out[col] = v
  }
  return out
}

export function packFormGraphBody(body: Record<string, any>) {
  const out: Record<string, any> = {}
  for (const col of FORM_GRAPH_COLUMNS) {
    if (body[col] !== undefined) out[col] = body[col]
  }
  if (typeof out.settings !== 'object' || out.settings === null) out.settings = {}
  if (typeof out.title !== 'string') out.title = 'Untitled form graph'
  return out
}

/** UI label for each node kind — used in the diagram and node editor. */
export const FORM_NODE_KIND_LABEL: Record<FormNodeKind, string> = {
  starter: 'Starter (root)',
  blank: 'Blank form',
  preset_common_details: 'Common details',
  preset_olympiad_questions: 'Olympiad questions',
  preset_team_info: 'Team info',
}

export const FORM_NODE_KIND_BADGE: Record<FormNodeKind, string> = {
  starter: 'ROOT',
  blank: 'BLANK',
  preset_common_details: 'COMMON',
  preset_olympiad_questions: 'QUESTIONS',
  preset_team_info: 'TEAM',
}
