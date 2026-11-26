// Builds the formatted Excel (.xlsx) download for an activity's registrations.
//
// Pure function: takes already-loaded rows + the form graph's nodes and returns
// a workbook Buffer. The route (app/api/admin/activity-sessions/[sessionId]/
// registrations.xlsx) does the Supabase reads; keeping this file free of I/O
// makes it easy to test with plain objects.
//
// Sheets
//   Summary        totals + a table of entries per content type (terminal node)
//   All Entries    one row per submission, newest first, with a "Details" column
//   People         one row per person, with a count per form type
//   <form type>    one sheet per terminal node, with ONLY the columns that form
//                  actually asks for (long text wrapped, every uploaded file a
//                  clickable link in its own column)
//
// Why per-type sheets: two different end-forms of the same activity usually ask
// for different things. One flat sheet would be mostly empty columns.

import ExcelJS from 'exceljs'
import { normalizeBlocks } from '@/lib/formBlocks'

export type XlsxNode = {
  id: string
  label: string | null
  parent_id: string | null
  is_terminal: boolean | null
  fields: any[] | null
  behavior?: any
}

export type XlsxCategory = {
  id: string
  parent_id: string | null
  name: string
  form_field_schema: any[] | null
}

export type XlsxReg = {
  id: string
  member_id?: string | null
  form_node_id?: string | null
  form_graph_id?: string | null
  submitted_node_ids?: string[] | null
  category_id?: string | null
  full_name?: string | null
  phone?: string | null
  email?: string | null
  college?: string | null
  college_roll?: string | null
  hsc_session?: string | null
  division?: string | null
  project_name?: string | null
  custom_answers?: Record<string, any> | null
  team_members?: any[] | null
  team_name?: string | null
  payment_status?: string | null
  created_at?: string | null
}

export type XlsxInput = {
  title: string
  regs: XlsxReg[]
  nodes: XlsxNode[]
  categories?: XlsxCategory[]
  generatedAt?: Date
}

// ── look & feel ────────────────────────────────────────────────────────────
const HEADER_FILL = 'FF0F766E'   // teal-700
const HEADER_FONT = 'FFFFFFFF'
const STRIPE_FILL = 'FFF1F5F9'   // slate-100
const BORDER = 'FFCBD5E1'        // slate-300
const LINK_FONT = 'FF1D4ED8'     // blue-700
const FONT = 'Calibri'
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000   // Excel dates carry no zone; show Dhaka time
const MAX_CELL = 32000           // Excel hard limit is 32 767 chars per cell
const MAX_FILE_COLS = 30

type Col = {
  header: string
  width: number
  kind: 'text' | 'long' | 'date' | 'number' | 'link' | 'center'
  get: (r: Row) => any
}

// A registration after we have worked out which content type / path it belongs to.
type Row = {
  reg: XlsxReg
  n: number                 // 1-based submission number (oldest = 1)
  groupKey: string          // terminal node id, or "cat:<id>" for legacy, or "none"
  groupLabel: string        // label of the terminal node the entry ended on
  pathLabel: string         // all node labels on the path, joined with " > "
  fieldDefs: FieldDef[]     // the custom fields this entry's path asks for, in order
  answers: Record<string, any>
}

type FieldDef = { key: string; label: string; type: string }

// ── small helpers ──────────────────────────────────────────────────────────
function clip(s: string): string {
  return s.length > MAX_CELL ? s.slice(0, MAX_CELL - 1) + '…' : s
}

function isHttp(u: unknown): u is string {
  return typeof u === 'string' && /^https?:\/\//i.test(u) && u.length < 2000
}

function fileNameFromUrl(url: string): string {
  try {
    const last = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || '')
    return last || url
  } catch {
    return url
  }
}

function toDhakaDate(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return null
  return new Date(t + DHAKA_OFFSET_MS)
}

/** Flatten any stored answer into plain readable text. */
function answerText(v: any): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (Array.isArray(v)) return v.map(answerText).filter(Boolean).join(', ')
  if (typeof v === 'object') {
    // Some answers are {label/value/url} objects; prefer something readable.
    const o: any = v
    if (typeof o.url === 'string') return o.url
    if (typeof o.value === 'string' || typeof o.value === 'number') return String(o.value)
    if (typeof o.label === 'string') return o.label
    try { return JSON.stringify(v) } catch { return '' }
  }
  return String(v)
}

/** URLs held by a file/photo answer (array of strings, a single string, or objects with .url). */
function fileUrls(v: any): string[] {
  const arr = Array.isArray(v) ? v : v ? [v] : []
  return arr
    .map((x: any) => (typeof x === 'string' ? x : x && typeof x.url === 'string' ? x.url : ''))
    .filter(Boolean)
}

function isFileType(t: string) { return t === 'file' || t === 'photo' }

/** Excel sheet names: ≤31 chars, none of  \ / ? * [ ] :  and unique (case-insensitive). */
function makeSheetNamer() {
  const used = new Set<string>()
  return (raw: string): string => {
    let base = (raw || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^'+|'+$/g, '') || 'Sheet'
    base = base.slice(0, 31)
    let name = base, i = 2
    while (used.has(name.toLowerCase())) {
      const suffix = ` (${i++})`
      name = base.slice(0, 31 - suffix.length) + suffix
    }
    used.add(name.toLowerCase())
    return name
  }
}

function styleHeader(row: ExcelJS.Row) {
  row.height = 30
  row.eachCell(cell => {
    cell.font = { name: FONT, bold: true, color: { argb: HEADER_FONT }, size: 11 }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }
    cell.border = { top: thin(), bottom: thin(), left: thin(), right: thin() }
  })
}

function thin(): Partial<ExcelJS.Border> {
  return { style: 'thin', color: { argb: BORDER } }
}

function styleBody(ws: ExcelJS.Worksheet, firstRow: number, cols: Col[]) {
  for (let r = firstRow; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const stripe = (r - firstRow) % 2 === 1
    for (let c = 1; c <= cols.length; c++) {
      const cell = row.getCell(c)
      const kind = cols[c - 1].kind
      cell.alignment = {
        vertical: 'top',
        horizontal: kind === 'number' || kind === 'center' ? 'center' : 'left',
        wrapText: kind !== 'date' && kind !== 'number',
      }
      cell.border = { top: thin(), bottom: thin(), left: thin(), right: thin() }
      if (stripe) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: STRIPE_FILL } }
      if (kind === 'date') cell.numFmt = 'dd mmm yyyy, hh:mm'
      if (!cell.font || !cell.font.color) cell.font = { name: FONT, size: 11 }
    }
  }
}

/** Write a standard "table" sheet: frozen header, filter, widths, zebra rows. */
function writeTable(ws: ExcelJS.Worksheet, cols: Col[], rows: Row[], freezeCols = 0) {
  ws.columns = cols.map(c => ({ header: c.header, width: c.width }))
  styleHeader(ws.getRow(1))
  for (const r of rows) {
    const values = cols.map(c => {
      const v = c.get(r)
      if (typeof v === 'string') return clip(v)
      if (v && typeof v === 'object' && 'hyperlink' in v) return ''   // filled in as a real link below
      return v
    })
    const row = ws.addRow(values)
    // Real hyperlinks for link columns: the getter returns {text, hyperlink}.
    cols.forEach((c, i) => {
      if (c.kind !== 'link') return
      const v = c.get(r)
      if (v && typeof v === 'object' && v.hyperlink) {
        const cell = row.getCell(i + 1)
        cell.value = { text: clip(String(v.text || v.hyperlink)), hyperlink: v.hyperlink }
        cell.font = { name: FONT, size: 11, underline: true, color: { argb: LINK_FONT } }
      }
    })
  }
  styleBody(ws, 2, cols)
  ws.views = [{ state: 'frozen', xSplit: freezeCols, ySplit: 1, activeCell: 'A2' }]
  if (rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } }
  ws.properties.defaultRowHeight = 18
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
}

// ── main ───────────────────────────────────────────────────────────────────
export async function buildRegistrationsWorkbook(input: XlsxInput): Promise<Buffer> {
  const { title, regs, nodes, categories = [] } = input
  const generatedAt = input.generatedAt || new Date()

  const nodeById = new Map(nodes.map(n => [n.id, n]))
  const catById = new Map(categories.map(c => [c.id, c]))

  // Custom (non-built-in) field definitions per node / category, in form order.
  const defsFromBlocks = (blocks: any[] | null | undefined): FieldDef[] => {
    const out: FieldDef[] = []
    for (const f of normalizeBlocks(blocks || [])) {
      if (f.kind !== 'field' || (f as any).is_builtin) continue
      const key = f.key || f.id
      if (!key) continue
      out.push({ key, label: f.label || key, type: String(f.type || 'text') })
    }
    return out
  }
  const nodeDefs = new Map<string, FieldDef[]>()
  for (const n of nodes) nodeDefs.set(n.id, defsFromBlocks(n.fields))

  const catBreadcrumb = (cid: string): string => {
    const names: string[] = []
    let c: XlsxCategory | undefined = catById.get(cid)
    let guard = 0
    while (c && guard++ < 50) { names.unshift(c.name); c = c.parent_id ? catById.get(c.parent_id) : undefined }
    return names.join(' > ')
  }

  // Oldest first so "#" is the submission order, then flip for display.
  const sorted = [...regs].sort((a, b) => Date.parse(a.created_at || '') - Date.parse(b.created_at || ''))
  const rows: Row[] = sorted.map((reg, i) => {
    const answers = (reg.custom_answers || {}) as Record<string, any>
    const ids = Array.isArray(reg.submitted_node_ids) ? reg.submitted_node_ids : []
    if (reg.form_graph_id && ids.length) {
      const last = ids[ids.length - 1]
      const lastNode = nodeById.get(last)
      const defs: FieldDef[] = []
      const seen = new Set<string>()
      for (const id of ids) for (const d of nodeDefs.get(id) || []) {
        if (!seen.has(d.key)) { seen.add(d.key); defs.push(d) }
      }
      return {
        reg, n: i + 1, answers, fieldDefs: defs,
        groupKey: last,
        groupLabel: lastNode?.label || 'Unknown form',
        pathLabel: ids.map(id => nodeById.get(id)?.label || '').filter(Boolean).join(' > '),
      }
    }
    if (reg.category_id) {
      return {
        reg, n: i + 1, answers,
        fieldDefs: defsFromBlocks(catById.get(reg.category_id)?.form_field_schema),
        groupKey: `cat:${reg.category_id}`,
        groupLabel: catById.get(reg.category_id)?.name || 'Category',
        pathLabel: catBreadcrumb(reg.category_id),
      }
    }
    return { reg, n: i + 1, answers, fieldDefs: [], groupKey: 'none', groupLabel: 'Registration', pathLabel: '' }
  })
  const newestFirst = [...rows].reverse()

  // Who is "the same person"? In order of trust: logged-in member account, then
  // email, then phone, then (last resort) exact name. An email or phone that was
  // once submitted while logged in is linked to that account, so entries made
  // logged-out by the same person still merge. Different details with no account
  // link (e.g. a new email each time) cannot be matched and count as separate people.
  const normPhone = (v?: string | null) => (v || '').replace(/\D/g, '')
  const aliasE = new Map<string, string>(), aliasP = new Map<string, string>()
  for (const r of regs) {
    if (!r.member_id) continue
    const mk = `m:${r.member_id}`
    if (r.email?.trim()) aliasE.set(r.email.trim().toLowerCase(), mk)
    if (normPhone(r.phone)) aliasP.set(normPhone(r.phone), mk)
  }
  const personKey = (r: XlsxReg): string =>
    r.member_id ? `m:${r.member_id}`
    : r.email?.trim() && aliasE.has(r.email.trim().toLowerCase()) ? aliasE.get(r.email.trim().toLowerCase())!
    : normPhone(r.phone) && aliasP.has(normPhone(r.phone)) ? aliasP.get(normPhone(r.phone))!
    : r.email?.trim() ? `e:${r.email.trim().toLowerCase()}`
    : normPhone(r.phone) ? `p:${normPhone(r.phone)}`
    : `n:${(r.full_name || r.id).trim().toLowerCase()}`
  const matchedBy = (k: string) =>
    k.startsWith('m:') ? 'Account' : k.startsWith('e:') ? 'Email' : k.startsWith('p:') ? 'Phone' : 'Name only'

  // Group rows by content type (keeps first-seen order of the form, not of submissions).
  const groups = new Map<string, { label: string; rows: Row[] }>()
  for (const r of rows) {
    if (!groups.has(r.groupKey)) groups.set(r.groupKey, { label: r.groupLabel, rows: [] })
    groups.get(r.groupKey)!.rows.push(r)
  }
  const groupList = [...groups.entries()]
    .map(([key, g]) => ({ key, ...g }))
    .sort((a, b) => b.rows.length - a.rows.length || a.label.localeCompare(b.label))

  const wb = new ExcelJS.Workbook()
  wb.creator = 'NDSC'
  wb.created = generatedAt
  const sheetName = makeSheetNamer()
  // Reserve every sheet name up front so cross-sheet links can be built.
  const nameSummary = sheetName('Summary')
  const nameAll = sheetName('All Entries')
  const namePeople = sheetName('People')
  const groupSheet = new Map(groupList.map(g => [g.key, sheetName(g.label)]))
  const internalLink = (sheet: string, cell: string) => `#'${sheet.replace(/'/g, "''")}'!${cell}`
  // Where each entry lives in its form-type sheet (newest first; row 1 is the header).
  const entryRow = new Map<string, string>()
  for (const g of groupList) [...g.rows].reverse().forEach((r, i) => entryRow.set(r.reg.id, internalLink(groupSheet.get(g.key)!, `A${i + 2}`)))

  // ── Summary ──────────────────────────────────────────────────────────────
  const people = new Set(rows.map(r => personKey(r.reg)))
  const sum = wb.addWorksheet(nameSummary, { views: [{ showGridLines: false }] })
  sum.columns = [{ width: 38 }, { width: 14 }, { width: 16 }, { width: 4 }]
  sum.mergeCells('A1:C1')
  sum.getCell('A1').value = clip(title || 'Registrations')
  sum.getCell('A1').font = { name: FONT, size: 18, bold: true, color: { argb: HEADER_FILL } }
  sum.getRow(1).height = 30
  const stamp = new Date(generatedAt.getTime() + DHAKA_OFFSET_MS)
  sum.getCell('A2').value = `Exported ${stamp.toISOString().slice(0, 16).replace('T', ' ')} (Dhaka time)`
  sum.getCell('A2').font = { name: FONT, size: 10, italic: true, color: { argb: 'FF64748B' } }

  const kv: [string, number][] = [['Total entries', rows.length], ['Unique people', people.size], ['Form types', groupList.length]]
  kv.forEach(([k, v], i) => {
    const r = 4 + i
    sum.getCell(`A${r}`).value = k
    sum.getCell(`A${r}`).font = { name: FONT, size: 12, color: { argb: 'FF475569' } }
    sum.getCell(`B${r}`).value = v
    sum.getCell(`B${r}`).font = { name: FONT, size: 14, bold: true }
    sum.getCell(`B${r}`).alignment = { horizontal: 'center' }
  })

  const th = 9
  ;['Form type', 'Entries', 'People'].forEach((h, i) => { sum.getCell(th, i + 1).value = h })
  styleHeader(sum.getRow(th))
  sum.getRow(th).height = 24
  groupList.forEach((g, i) => {
    const r = th + 1 + i
    sum.getCell(r, 1).value = { text: clip(g.label), hyperlink: internalLink(groupSheet.get(g.key)!, 'A1') }
    sum.getCell(r, 2).value = g.rows.length
    sum.getCell(r, 3).value = new Set(g.rows.map(x => personKey(x.reg))).size
    for (let c = 1; c <= 3; c++) {
      const cell = sum.getCell(r, c)
      cell.font = c === 1 ? { name: FONT, size: 11, underline: true, color: { argb: LINK_FONT } } : { name: FONT, size: 11 }
      cell.border = { top: thin(), bottom: thin(), left: thin(), right: thin() }
      cell.alignment = { horizontal: c === 1 ? 'left' : 'center', vertical: 'middle' }
      if (i % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: STRIPE_FILL } }
    }
  })
  if (!groupList.length) sum.getCell(th + 1, 1).value = 'No completed entries yet.'

  // Short "how to read this workbook" guide (plain text so it stays accurate for any form).
  const guide = th + groupList.length + 3
  const notes: [string, string][] = [
    ['How to read this workbook', ''],
    [nameAll, 'Every entry, newest first. "Open entry" jumps to the entry\'s row in its own form-type sheet; File 1, File 2… are clickable links to everything the person uploaded.'],
    [namePeople, 'One row per person with how many entries they made per form type. "Matched by" says how entries were grouped (Account, Email, Phone or Name only).'],
    ['Form-type sheets (listed above)', 'One sheet per end-form, with only the questions that form asks. Uploaded files are links, one per column.'],
  ]
  notes.forEach(([k, v], i) => {
    const r = guide + i
    sum.getCell(r, 1).value = k
    sum.getCell(r, 1).font = { name: FONT, size: i === 0 ? 12 : 11, bold: true, color: { argb: i === 0 ? HEADER_FILL : 'FF334155' } }
    sum.getCell(r, 1).alignment = { vertical: 'top', wrapText: true }
    if (v) {
      sum.mergeCells(r, 2, r, 3)
      sum.getCell(r, 2).value = v
      sum.getCell(r, 2).font = { name: FONT, size: 10, color: { argb: 'FF475569' } }
      sum.getCell(r, 2).alignment = { vertical: 'top', wrapText: true }
      sum.getRow(r).height = 62
    }
  })
  sum.getColumn(2).width = 30
  sum.getColumn(3).width = 34

  // ── All Entries ──────────────────────────────────────────────────────────
  const detailsOf = (r: Row): string => {
    const lines: string[] = []
    for (const d of r.fieldDefs) {
      const v = r.answers[d.key]
      if (isFileType(d.type)) {
        const n = fileUrls(v).length
        if (n) lines.push(`${d.label}: ${n} file${n === 1 ? '' : 's'}`)
        continue
      }
      let t = answerText(v)
      if (!t) continue
      if (t.length > 300) t = t.slice(0, 299) + '…'
      lines.push(`${d.label}: ${t}`)
    }
    return lines.join('\n')
  }
  const personCols: Col[] = [
    { header: 'Name', width: 24, kind: 'text', get: r => r.reg.full_name || '' },
    { header: 'Email', width: 28, kind: 'text', get: r => r.reg.email || '' },
    { header: 'Phone', width: 16, kind: 'text', get: r => r.reg.phone || '' },
    { header: 'College', width: 24, kind: 'text', get: r => r.reg.college || '' },
    { header: 'Roll', width: 10, kind: 'center', get: r => r.reg.college_roll || '' },
  ]
  // Every file the entry uploaded, in form order, whatever the field.
  const entryFiles = (r: Row): string[] =>
    r.fieldDefs.filter(d => isFileType(d.type)).flatMap(d => fileUrls(r.answers[d.key]))
  const fileCols = Math.min(MAX_FILE_COLS, Math.max(0, ...rows.map(r => entryFiles(r).length)))
  const wsAll = wb.addWorksheet(nameAll)
  writeTable(wsAll, [
    { header: '#', width: 6, kind: 'number', get: r => r.n },
    { header: 'Open entry', width: 12, kind: 'link', get: r => ({ text: 'Open ›', hyperlink: entryRow.get(r.reg.id) || '' }) },
    { header: 'Submitted (Dhaka time)', width: 21, kind: 'date', get: r => toDhakaDate(r.reg.created_at) },
    { header: 'Form type', width: 22, kind: 'text', get: r => r.groupLabel },
    ...personCols,
    { header: 'Details', width: 70, kind: 'long', get: detailsOf },
    ...Array.from({ length: fileCols }, (_, i): Col => ({
      header: `File ${i + 1}`, width: 30, kind: 'link',
      get: r => {
        const u = entryFiles(r)[i]
        if (!u) return ''
        return isHttp(u) ? { text: fileNameFromUrl(u), hyperlink: u } : u
      },
    })),
  ], newestFirst, 5)

  // ── People ─────────────────────────────────────────────────────────
  const people2 = new Map<string, { key: string; reg: XlsxReg; total: number; per: Map<string, number> }>()
  for (const r of rows) {   // oldest → newest, so the latest details win below
    const k = personKey(r.reg)
    const p = people2.get(k) || { key: k, reg: r.reg, total: 0, per: new Map() }
    p.reg = { ...p.reg, ...Object.fromEntries(Object.entries(r.reg).filter(([, v]) => v)) }
    p.total++
    p.per.set(r.groupKey, (p.per.get(r.groupKey) || 0) + 1)
    people2.set(k, p)
  }
  const peopleRows = [...people2.values()]
    .sort((a, b) => b.total - a.total || (a.reg.full_name || '').localeCompare(b.reg.full_name || ''))
  const wsPeople = wb.addWorksheet(namePeople)
  const pcols: Col[] = [
    { header: 'Name', width: 24, kind: 'text', get: r => r.reg.full_name || '' },
    { header: 'Email', width: 28, kind: 'text', get: r => r.reg.email || '' },
    { header: 'Phone', width: 16, kind: 'text', get: r => r.reg.phone || '' },
    { header: 'College', width: 24, kind: 'text', get: r => r.reg.college || '' },
    { header: 'Roll', width: 10, kind: 'center', get: r => r.reg.college_roll || '' },
    { header: 'Total entries', width: 14, kind: 'number', get: r => (r as any).__total },
    { header: 'Matched by', width: 13, kind: 'center', get: r => matchedBy((r as any).__key) },
    ...groupList.map(g => ({
      header: g.label, width: Math.min(Math.max(g.label.length + 2, 12), 26), kind: 'number' as const,
      get: (r: Row) => (r as any).__per.get(g.key) || '',
    })),
  ]
  writeTable(wsPeople, pcols,
    peopleRows.map((p, i) => ({
      reg: p.reg, n: i + 1, groupKey: '', groupLabel: '', pathLabel: '', fieldDefs: [], answers: {},
      __total: p.total, __per: p.per, __key: p.key,
    } as Row)), 1)

  // ── One sheet per content type ───────────────────────────────────────────
  for (const g of groupList) {
    const gRows = [...g.rows].reverse()   // newest first
    // Union of fields across this group's rows (a node's fields rarely differ
    // between rows, but a form edited mid-collection can leave older answers).
    const defs: FieldDef[] = []
    const seen = new Set<string>()
    for (const r of gRows) for (const d of r.fieldDefs) if (!seen.has(d.key)) { seen.add(d.key); defs.push(d) }

    const any = (f: (x: XlsxReg) => any) => gRows.some(r => !!f(r.reg))
    const cols: Col[] = [
      { header: '#', width: 6, kind: 'number', get: r => r.n },
      { header: 'Submitted (Dhaka time)', width: 21, kind: 'date', get: r => toDhakaDate(r.reg.created_at) },
      ...personCols,
    ]
    if (any(r => r.hsc_session)) cols.push({ header: 'HSC session', width: 12, kind: 'center', get: r => r.reg.hsc_session || '' })
    if (any(r => r.division)) cols.push({ header: 'Division', width: 14, kind: 'text', get: r => r.reg.division || '' })
    if (any(r => r.team_name)) cols.push({ header: 'Team', width: 20, kind: 'text', get: r => r.reg.team_name || '' })
    if (any(r => r.payment_status && r.payment_status !== 'none')) cols.push({ header: 'Payment', width: 12, kind: 'center', get: r => r.reg.payment_status || '' })

    for (const d of defs) {
      if (isFileType(d.type)) {
        const most = Math.min(MAX_FILE_COLS, Math.max(1, ...gRows.map(r => fileUrls(r.answers[d.key]).length)))
        for (let i = 0; i < most; i++) {
          cols.push({
            header: most === 1 ? d.label : `${d.label} (${i + 1})`,
            width: 30, kind: 'link',
            get: r => {
              const u = fileUrls(r.answers[d.key])[i]
              if (!u) return ''
              return isHttp(u) ? { text: fileNameFromUrl(u), hyperlink: u } : u
            },
          })
        }
        continue
      }
      const longish = d.type === 'textarea'
      const numeric = d.type === 'number'
      cols.push({
        header: d.label, kind: numeric ? 'number' : longish ? 'long' : 'text',
        width: longish ? 60 : numeric ? 12 : 26,
        get: r => {
          const v = r.answers[d.key]
          if (numeric && v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v))) return Number(v)
          return answerText(v)
        },
      })
    }

    // Team members (only when some row has them), one cell per member.
    const maxTeam = Math.min(12, Math.max(0, ...gRows.map(r => (Array.isArray(r.reg.team_members) ? r.reg.team_members.length : 0))))
    for (let i = 0; i < maxTeam; i++) {
      cols.push({
        header: `Team member ${i + 1}`, width: 30, kind: 'text',
        get: r => {
          const m = Array.isArray(r.reg.team_members) ? r.reg.team_members[i] : null
          if (!m) return ''
          return [m.full_name, m.email, m.phone].filter(Boolean).join('\n')
        },
      })
    }

    writeTable(wb.addWorksheet(groupSheet.get(g.key)!), cols, gRows, 4)
  }

  const out = await wb.xlsx.writeBuffer()
  return Buffer.from(out as ArrayBuffer)
}
