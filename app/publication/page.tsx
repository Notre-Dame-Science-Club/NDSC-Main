'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookOpen, Download, X, ChevronRight } from 'lucide-react'
import PdfViewer from './PdfViewer'
import Book3D from './Book3D'

type Publication = {
  id: string
  title: string
  description: string
  category: string
  published_year: number
  cover_image_url: string
  pdf_url: string
  flipbook_url?: string | null
}

const FEATURED_CATEGORIES = ['annual_magazine', 'wall_magazine', 'trimatrik', 'abhishkar'] as const

const CATEGORY_META: Record<string, { sectionLabel: string; title: string; subtitle: string; accent: string; linkLabel: string }> = {
  annual_magazine: { sectionLabel: 'Annual Publication', title: 'অদ্রি (AUDRI)', subtitle: 'Annual Publication', accent: 'var(--blue)', linkLabel: 'VIEW PREVIOUS' },
  wall_magazine: { sectionLabel: 'Club Publication', title: 'WALL MAGAZINE', subtitle: 'Club Publication', accent: 'var(--blue)', linkLabel: 'VIEW PREVIOUS' },
  trimatrik: { sectionLabel: '3D Wall Magazine', title: 'TRIMATRIK', subtitle: '3D Wall Magazine', accent: 'var(--accent2)', linkLabel: 'VIEW PREVIOUS' },
  abhishkar: { sectionLabel: 'Focus Publication', title: 'ABHISHKAR FOCUS', subtitle: 'Focus Publication', accent: 'var(--accent)', linkLabel: 'VIEW PREVIOUS' },
}

const formatCategoryLabel = (category: string) => {
  const cleaned = category.replace(/_/g, ' ').trim()
  if (!cleaned) return 'Publication'
  return cleaned.replace(/\b\w/g, (char) => char.toUpperCase())
}

const getCategoryMeta = (category: string) => {
  const known = CATEGORY_META[category]
  if (known) return known
  return {
    sectionLabel: 'Publication',
    title: formatCategoryLabel(category),
    subtitle: 'Publication',
    accent: 'var(--blue)',
    linkLabel: 'VIEW PREVIOUS',
  }
}

export default function PublicationPage() {
  const [pubs, setPubs] = useState<Publication[]>([])
  const [localCategories, setLocalCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [pdfOpen, setPdfOpen] = useState(false)
  const [selectedPub, setSelectedPub] = useState<Publication | null>(null)

  useEffect(() => {
    fetch('/api/publications?latest=true')
      .then(r => r.json())
      .then(d => { setPubs(Array.isArray(d) ? d : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    // Categories are derived from the publications data already fetched
  }, [])

  const get = (cat: string) => pubs.find(p => p.category === cat) || null
  const openPdf = (pub: Publication) => { setSelectedPub(pub); setPdfOpen(true) }

  const audri = get('annual_magazine')
  const wall = get('wall_magazine')
  const trimatrik = get('trimatrik')
  const abhishkar = get('abhishkar')
  const extraCategories = Array.from(new Set([
    ...localCategories,
    ...pubs.map(pub => pub.category),
  ].filter((category) => !FEATURED_CATEGORIES.includes(category as (typeof FEATURED_CATEGORIES)[number]))))

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ paddingTop: '72px' }}>
      <p style={{ color: 'var(--muted)', fontFamily: "var(--font-mono)" }}>LOADING...</p>
    </div>
  )

  return (
    <div className="min-h-screen" style={{ paddingTop: '72px', background: 'var(--bg)' }}>

      {pdfOpen && selectedPub && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(0,0,0,0.97)' }}>
          <div className="flex items-center justify-between px-6 py-3 border-b shrink-0"
            style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
            <span className="text-sm font-bold truncate"
              style={{ fontFamily: 'inherit', color: 'var(--blue)' }}>
              {selectedPub.title}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <a href={selectedPub.pdf_url} download
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold border"
                style={{ borderColor: 'var(--blue)', color: 'var(--blue)' }}>
                <Download size={12} /> Download
              </a>
              <button onClick={() => setPdfOpen(false)}
                className="p-1.5 rounded border"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                <X size={16} />
              </button>
            </div>
          </div>
          <PdfViewer url={selectedPub.pdf_url} flipbookUrl={selectedPub.flipbook_url} />
        </div>
      )}

      {/* AUDRI */}
      <section className="nd-audri py-24 border-b relative"
        style={{
          background: 'linear-gradient(180deg, #0a0a15 0%, #050510 50%, var(--bg) 100%)',
          borderColor: 'var(--border)',
          minHeight: '100vh'
        }}>
        {/* Animated background grid */}
        <div className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'linear-gradient(rgba(0, 150, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 150, 255, 0.1) 1px, transparent 1px)',
            backgroundSize: '50px 50px',
            animation: 'gridMove 20s linear infinite'
          }} />

        <style jsx>{`
          @keyframes gridMove {
            0% { transform: translate(0, 0); }
            100% { transform: translate(50px, 50px); }
          }
        `}</style>

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="reveal section-label mb-2 text-center">Annual Publication</div>

          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* 3D Book */}
            <div className="flex justify-center lg:justify-end">
              {audri ? (
                <Book3D
                  coverImageUrl={audri.cover_image_url || undefined}
                  title={audri.title}
                  onClick={() => (audri.pdf_url || audri.flipbook_url) && openPdf(audri)}
                />
              ) : (
                <div className="w-full max-w-md aspect-[3/4] rounded-xl flex items-center justify-center opacity-20"
                  style={{ border: '2px dashed var(--border)', background: 'var(--bg2)' }}>
                  <BookOpen size={80} />
                </div>
              )}
            </div>

            {/* Text Content */}
            <div className="flex flex-col justify-center">
              <h1 className="reveal text-5xl md:text-6xl lg:text-7xl font-black mb-4 leading-tight"
                style={{ fontFamily: 'inherit' }}>
                অদ্রি
                <br />
                <span style={{
                  color: 'var(--blue)',
                  textShadow: '0 0 30px rgba(0, 150, 255, 0.5)'
                }}>AUDRI</span>
              </h1>

              {audri ? (
                <div className="flex flex-col gap-6">
                  <h2 className="text-xl font-bold" style={{ color: 'var(--muted)' }}>
                    {audri.title}
                  </h2>

                  {audri.description && (
                    <p className="text-base leading-relaxed max-w-xl"
                      style={{ color: 'var(--muted)', lineHeight: '1.8' }}>
                      {audri.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 mt-4">
                    {/* READ ONLINE used to point at one hardcoded Heyzine link,
                        so it always opened the 2025 issue. Now it opens this
                        issue's own flip-book, or its PDF if none is set. */}
                    {(audri.flipbook_url || audri.pdf_url) && (
                      <button
                        onClick={() => openPdf(audri)}
                        className="flex items-center gap-2 px-8 py-4 font-black text-sm tracking-widest rounded inline-flex transition-all duration-300 hover:scale-105 hover:shadow-xl"
                        style={{
                          background: 'var(--blue)',
                          color: '#000',
                          fontFamily: 'inherit',
                          boxShadow: '0 0 30px rgba(0, 150, 255, 0.4)'
                        }}
                      >
                        <BookOpen size={18} /> READ ONLINE
                      </button>
                    )}
                    {audri.pdf_url && (
                      <a href={audri.pdf_url} download
                        className="flex items-center gap-2 px-8 py-4 font-black text-sm tracking-widest rounded border transition-all duration-300 hover:bg-opacity-10 hover:scale-105"
                        style={{
                          borderColor: 'var(--blue)',
                          color: 'var(--blue)',
                          fontFamily: 'inherit',
                          background: 'rgba(0, 150, 255, 0.05)'
                        }}>
                        <Download size={18} /> DOWNLOAD
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-base" style={{ color: 'var(--muted)' }}>Coming soon.</p>
              )}
            </div>
          </div>

          {/* Previous AUDRI editions */}
          <PreviousEditions category="annual_magazine" accentColor="var(--blue)" />
        </div>
      </section>

      {/* Wall Magazine */}
      <section className="py-20 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="reveal section-label mb-2">Club Publication</div>
          <div className="reveal flex items-end justify-between mb-10 flex-wrap gap-4">
            <h2 className="text-3xl font-black" style={{ fontFamily: 'inherit' }}>
              WALL <span style={{ color: 'var(--blue)' }}>MAGAZINE</span>
            </h2>
            <Link href="/publication/wall_magazine"
              className="flex items-center gap-1.5 text-xs font-bold tracking-widest"
              style={{ color: 'var(--muted)', fontFamily: "var(--font-mono)" }}>
              VIEW PREVIOUS <ChevronRight size={12} />
            </Link>
          </div>
          {wall ? (
            <FeatureCard pub={wall} accentColor="var(--blue)" imageRight={false} onRead={openPdf} />
          ) : (
            <EmptyState label="Wall Magazine" />
          )}
        </div>
      </section>

      {/* Trimatrik */}
      <section className="py-20 border-b"
        style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="reveal section-label mb-2">3D Wall Magazine</div>
          <div className="reveal flex items-end justify-between mb-10 flex-wrap gap-4">
            <h2 className="text-3xl font-black" style={{ fontFamily: 'inherit' }}>
              <span style={{ color: 'var(--accent2)' }}>TRIMATRIK</span>
            </h2>
            <Link href="/publication/trimatrik"
              className="flex items-center gap-1.5 text-xs font-bold tracking-widest"
              style={{ color: 'var(--muted)', fontFamily: "var(--font-mono)" }}>
              VIEW PREVIOUS <ChevronRight size={12} />
            </Link>
          </div>
          {trimatrik ? (
            <FeatureCard pub={trimatrik} accentColor="var(--accent2)" imageRight={true} onRead={openPdf} />
          ) : (
            <EmptyState label="Trimatrik" />
          )}
        </div>
      </section>

      {/* Abhishkar */}
      <section className="py-20" style={{ background: 'var(--bg)' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="reveal section-label mb-2">Focus Publication</div>
          <div className="reveal flex items-end justify-between mb-10 flex-wrap gap-4">
            <h2 className="text-3xl font-black" style={{ fontFamily: 'inherit' }}>
              <span style={{ color: 'var(--accent)' }}>ABHISHKAR</span> FOCUS
            </h2>
            <Link href="/publication/abhishkar"
              className="flex items-center gap-1.5 text-xs font-bold tracking-widest"
              style={{ color: 'var(--muted)', fontFamily: "var(--font-mono)" }}>
              VIEW PREVIOUS <ChevronRight size={12} />
            </Link>
          </div>
          {abhishkar ? (
            <FeatureCard pub={abhishkar} accentColor="var(--accent)" imageRight={false} onRead={openPdf} />
          ) : (
            <EmptyState label="Abhishkar Focus" />
          )}
        </div>
      </section>

      {extraCategories.map((category) => {
        const meta = getCategoryMeta(category)
        const pub = get(category)
        return (
          <section key={category} className="py-20 border-t" style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
            <div className="max-w-7xl mx-auto px-6">
              <div className="reveal section-label mb-2">{meta.sectionLabel}</div>
              <div className="reveal flex items-end justify-between mb-10 flex-wrap gap-4">
                <h2 className="text-3xl font-black" style={{ fontFamily: 'inherit' }}>
                  <span style={{ color: meta.accent }}>{meta.title.toUpperCase()}</span>
                </h2>
                <Link href={`/publication/${category}`}
                  className="flex items-center gap-1.5 text-xs font-bold tracking-widest"
                  style={{ color: 'var(--muted)', fontFamily: "var(--font-mono)" }}>
                  {meta.linkLabel} <ChevronRight size={12} />
                </Link>
              </div>
              {pub ? (
                <FeatureCard pub={pub} accentColor={meta.accent} imageRight={false} onRead={openPdf} />
              ) : (
                <EmptyState label={meta.title} />
              )}
              <PreviousEditions category={category} accentColor={meta.accent} />
            </div>
          </section>
        )
      })}
    </div>
  )
}

function PreviousEditions({ category, accentColor }: { category: string; accentColor: string }) {
  const [items, setItems] = useState<Publication[]>([])

  useEffect(() => {
    fetch(`/api/publications?category=${category}`)
      .then(r => r.json())
      .then(d => setItems(Array.isArray(d) ? d.slice(1) : []))
      .catch(() => {})
  }, [category])

  if (items.length === 0) return null

  return (
    <div className="mt-16 pt-10 border-t" style={{ borderColor: 'var(--border)' }}>
      <p className="text-xs font-bold tracking-widest mb-6"
        style={{ color: 'var(--muted)', fontFamily: "var(--font-mono)" }}>
        READ PREVIOUS EDITIONS
      </p>
      <div className="flex flex-wrap gap-5">
        {items.map(pub => (
          <PrevCover key={pub.id} pub={pub} accentColor={accentColor} />
        ))}
      </div>
    </div>
  )
}

function PrevCover({ pub, accentColor }: { pub: Publication; accentColor: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'rgba(0,0,0,0.97)' }}>
          <div className="flex items-center justify-between px-6 py-3 border-b shrink-0"
            style={{ borderColor: 'var(--border)', background: 'var(--bg2)' }}>
            <span className="text-sm font-bold" style={{ fontFamily: 'inherit', color: accentColor }}>
              {pub.title}
            </span>
            <div className="flex items-center gap-3">
              {pub.pdf_url && (
                <a href={pub.pdf_url} download
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold border"
                  style={{ borderColor: accentColor, color: accentColor }}>
                  <Download size={12} /> Download
                </a>
              )}
              <button onClick={() => setOpen(false)}
                className="p-1.5 rounded border"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                <X size={16} />
              </button>
            </div>
          </div>
          {(pub.pdf_url || pub.flipbook_url) && (
            <PdfViewer url={pub.pdf_url} flipbookUrl={pub.flipbook_url} />
          )}
        </div>
      )}

      <div className="reveal group cursor-pointer" style={{ width: 120 }}
        onClick={() => (pub.pdf_url || pub.flipbook_url) && setOpen(true)}>
        <div className="relative rounded-lg overflow-hidden mb-2 transition-transform duration-300 group-hover:-translate-y-1"
          style={{ border: `1px solid var(--border)` }}>
          {pub.cover_image_url ? (
            <img src={pub.cover_image_url} alt={pub.title} className="w-full h-auto object-contain" />
          ) : (
            <div className="w-full flex items-center justify-center opacity-30"
              style={{ height: 160, background: 'var(--bg2)' }}>
              <BookOpen size={28} />
            </div>
          )}
          {(pub.pdf_url || pub.flipbook_url) && (
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ background: 'rgba(0,0,0,0.65)' }}>
              <BookOpen size={20} style={{ color: accentColor }} />
            </div>
          )}
        </div>
        <p className="text-xs font-bold text-center truncate" style={{ color: 'var(--muted)' }}>
          {pub.published_year}
        </p>
      </div>
    </>
  )
}

function FeatureCard({
  pub, accentColor, imageRight, onRead
}: {
  pub: Publication; accentColor: string; imageRight: boolean; onRead: (p: Publication) => void
}) {
  const imgEl = (
    <div className="shrink-0 rounded-2xl overflow-hidden shadow-2xl" style={{ width: 260 }}>
      {pub.cover_image_url ? (
        <img src={pub.cover_image_url} alt={pub.title} className="w-full h-auto object-contain" />
      ) : (
        <div className="w-full flex items-center justify-center opacity-20"
          style={{ height: 340, border: '2px dashed var(--border)', background: 'var(--bg2)', borderRadius: 16 }}>
          <BookOpen size={56} />
        </div>
      )}
    </div>
  )

  const textEl = (
    <div className="flex flex-col justify-center flex-1">
      <span className="text-xs font-bold tracking-widest mb-3"
        style={{ color: accentColor, fontFamily: "var(--font-mono)" }}>
        {pub.published_year}
      </span>
      <h3 className="text-2xl md:text-3xl font-black mb-4" style={{ fontFamily: 'inherit' }}>
        {pub.title}
      </h3>
      {pub.description && (
        <p className="text-sm leading-loose mb-6 max-w-lg" style={{ color: 'var(--muted)' }}>
          {pub.description}
        </p>
      )}
      {(pub.pdf_url || pub.flipbook_url) && (
        <button onClick={() => onRead(pub)}
          className="self-start flex items-center gap-2 px-5 py-2.5 font-bold text-sm rounded"
          style={{ background: accentColor, color: '#000' }}>
          <BookOpen size={14} /> Read Now
        </button>
      )}
    </div>
  )

  return (
    <div className="reveal card-lift flex flex-col md:flex-row gap-12 items-center rounded-2xl border p-8 md:p-10"
      style={{ borderColor: 'var(--border)', background: 'rgba(255,255,255,0.02)' }}>
      {imageRight ? <>{textEl}{imgEl}</> : <>{imgEl}{textEl}</>}
    </div>
  )
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border p-12 text-center"
      style={{ borderColor: 'var(--border)', background: 'var(--card)' }}>
      <div className="mb-3 flex justify-center" style={{ color: 'var(--muted)' }}><BookOpen size={40} /></div>
      <p className="text-sm" style={{ color: 'var(--muted)' }}>No {label} published yet.</p>
    </div>
  )
}
