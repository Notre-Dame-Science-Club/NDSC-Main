'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import './session-gallery.css'

// Keep the admin's sequence. Never strand one photo at the end of a strip.
function strips(total: number, compact: boolean) {
  const rows: number[][] = []
  for (let start = 0; start < total;) {
    const left = total - start
    let count = compact ? (start === 0 && left % 2 ? 1 : 2) : (rows.length % 2 ? 3 : 2)
    if (!compact && left === 3) count = 3
    if (left - count === 1) count = 2
    count = Math.min(count, left)
    rows.push(Array.from({ length: count }, (_, j) => start + j))
    start += count
  }
  return rows
}

const number = (value: number) => String(value).padStart(2, '0')

export default function SessionGallery({ urls, title }: { urls: string[], title: string }) {
  const root = useRef<HTMLElement>(null)
  const viewer = useRef<HTMLDialogElement>(null)
  const touch = useRef<[number, number] | null>(null)
  const [compact, setCompact] = useState(true)
  const [active, setActive] = useState<number | null>(null)
  const [failed, setFailed] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)')
    const update = () => setCompact(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('in-frame')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.03 })
    root.current.querySelectorAll('.nd-shot-row').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [compact, urls])

  const total = urls.length
  const move = (by: number) => setActive(i => i === null ? null : (i + by + total) % total)
  const caption = (i: number) => title + ' — Photo ' + (i + 1) + ' of ' + total

  return (
    <section id="photographs" className="nd-session-photos" aria-label="Photo gallery" ref={root}>
      <header>
        <h2>Photo <em>gallery</em></h2>
        <span>{number(total)} {total === 1 ? 'frame' : 'frames'}</span>
      </header>
      {strips(total, compact).map(row => (
        <div className="nd-shot-row" key={row.join('-')}>
          {row.map(i => (
            <a href={urls[i]} target="_blank" rel="noopener noreferrer" key={i}
              aria-label={'View ' + caption(i)}
              onClick={e => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !viewer.current?.showModal) return
                e.preventDefault()
                setActive(i)
                viewer.current.showModal()
              }}>
              {failed.has(i) ? <span className="nd-photo-missing">Photo unavailable</span> :
                <img src={urls[i]} alt={caption(i)} loading="lazy" decoding="async"
                  onLoad={e => {
                    const img = e.currentTarget
                    // All items in a row share the same height at their native aspect ratios.
                    if (img.parentElement && img.naturalHeight) {
                      img.parentElement.style.flexGrow = String(img.naturalWidth / img.naturalHeight)
                      img.parentElement.classList.add('nd-shot-loaded')
                    }
                  }}
                  onError={() => setFailed(old => new Set(old).add(i))} />}
              <span className="nd-shot-index" aria-hidden="true">{number(i + 1)} <Expand size={16} /></span>
            </a>
          ))}
        </div>
      ))}

      <dialog className="nd-photo-viewer" ref={viewer} aria-label={title + ' gallery'}
        onClose={() => setActive(null)}
        onKeyDown={e => {
          if (e.key === 'ArrowRight') move(1)
          if (e.key === 'ArrowLeft') move(-1)
        }}>
        <div className="nd-viewer-top">
          <span>{title}</span>
          {active !== null && <a href={urls[active]} target="_blank" rel="noopener noreferrer"
            aria-label="Open original photo in a new tab"><ArrowUpRight size={22} /></a>}
          <button type="button" aria-label="Close gallery" onClick={() => viewer.current?.close()}><X /></button>
        </div>
        <div className="nd-viewer-image"
          onTouchStart={e => {
            const pt = e.touches[0]
            touch.current = e.touches.length === 1 ? [pt.clientX, pt.clientY] : null
          }}
          onTouchCancel={() => { touch.current = null }}
          onTouchEnd={e => {
            if (!touch.current || e.touches.length) return
            const dx = e.changedTouches[0].clientX - touch.current[0]
            const dy = e.changedTouches[0].clientY - touch.current[1]
            touch.current = null
            if (Math.abs(dx) > Math.max(44, 1.5 * Math.abs(dy))) move(dx < 0 ? 1 : -1)
          }}>
          {active !== null && (failed.has(active) ? <span>Photo unavailable</span> :
            <img key={active} src={urls[active]} alt={caption(active)} />)}
        </div>
        <div className="nd-viewer-index">
          {total > 1 && <button type="button" aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft /></button>}
          <span aria-live="polite">{number((active ?? 0) + 1)} / {number(total)}</span>
          {total > 1 && <button type="button" aria-label="Next photo" onClick={() => move(1)}><ChevronRight /></button>}
        </div>
      </dialog>
    </section>
  )
}
