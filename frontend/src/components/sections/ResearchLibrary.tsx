// Research library (Simeon 2026-11-17): impact report and papers as a slideshow under the
// Research page's eight areas, same look and mechanics as the Evidence tab's Proof carousel.
// Every card is a real link /research/<slug>/ (crawlable, shareable); a click opens the PDF
// in the same carbon modal the Evidence reports use. Kept as its own copy of the carousel
// for the same reason Proof.tsx documents: card shape and click behaviour differ.
import { IconDatabase, IconExternalLink } from '@tabler/icons-react'
import { ShareMenu } from '../ShareMenu'
import { useState, useEffect, useRef } from 'react'
import { prefersReducedMotion, beacon, TEAL, Reveal, useMobile, useModalExit, useWideCarousel } from './shared'
import { useLocale } from '../../hooks/useLocale'
import {
  RESEARCH_DOCS, LIBRARY_TEXT as TX, getResearchDoc, docPdfUrl, docPageUrl, docDoiUrl, docDataUrl,
  type ResearchDoc, type Locale,
} from '../../lib/researchLibrary'

function fmtDate(iso: string, locale: Locale) {
  const [y, m, d] = iso.split('-').map(Number)
  const months = locale === 'de'
    ? ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.']
    : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return locale === 'de' ? `${d}. ${months[m - 1]} ${y}` : `${d} ${months[m - 1]} ${y}`
}

function DocCard({ doc, onOpen }: { doc: ResearchDoc; onOpen: (slug: string) => void }) {
  const { locale } = useLocale()
  return (
    <a
      href={`/research/${doc.slug}/`}
      onClick={e => { e.preventDefault(); beacon('research_doc_card:' + doc.slug); onOpen(doc.slug) }}
      className="rfi-card-quiet rfi-hover-card rfi-glass-flat rfi-glass-solid"
      style={{
        borderRadius: 16, padding: 0, display: 'flex', flexDirection: 'column', flex: '1 1 0', minWidth: 0,
        textAlign: 'left', cursor: 'pointer', textDecoration: 'none', border: '1px solid var(--card-edge, rgba(255,255,255,0.12))',
        font: 'inherit', color: 'inherit', overflow: 'hidden',
      }}
    >
      <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <span style={{ fontSize: 'var(--fs-label)', fontWeight: 700, color: 'var(--accent-text)' }}>
            {TX.kind[doc.kind][locale]} · {fmtDate(doc.date, locale)}
          </span>
          <span style={{
            fontSize: 'var(--fs-label)', fontWeight: 700, padding: '3px 8px', borderRadius: 20, display: 'inline-flex', alignItems: 'center', gap: 3,
            border: '1px solid var(--text3)', color: 'var(--text2)', flexShrink: 0,
          }}>PDF</span>
        </div>
        <div style={{
          fontWeight: 900, fontSize: 'var(--fs-body)', lineHeight: 'var(--lh-tight)', display: '-webkit-box',
          WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>{doc.title[locale]}</div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-text)', fontSize: 'var(--fs-small)', fontWeight: 700, marginTop: 4 }}>
          {TX.open[locale]} &rarr;
        </div>
      </div>
    </a>
  )
}

export function ResearchLibrary({ onOpen }: { onOpen: (slug: string) => void }) {
  const { locale } = useLocale()
  const { perView, phone, cardBasis, rowStyle } = useWideCarousel()
  const reduced = prefersReducedMotion()
  const docs = RESEARCH_DOCS
  const n = docs.length
  const loop = !reduced && n > perView
  const trackRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const used = useRef(false)
  const [paused, setPaused] = useState(false)

  const markUsed = () => { if (!used.current) { used.current = true; beacon('research_carousel_used') } }

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const io = new IntersectionObserver(items => {
      items.forEach(item => {
        const card = item.target as HTMLElement
        card.style.opacity = String(0.45 + item.intersectionRatio * 0.55)
        card.style.transform = `scale(${0.94 + item.intersectionRatio * 0.06})`
      })
    }, { root: track, threshold: Array.from({ length: 21 }, (_, i) => i / 20) })
    cardRefs.current.forEach(card => card && io.observe(card))
    const onScroll = () => markUsed()
    track.addEventListener('scroll', onScroll, { once: true, passive: true })
    return () => { io.disconnect(); track.removeEventListener('scroll', onScroll) }
  }, [n, loop])

  // Endless ribbon (Simeon 22.11.: "von selbst durchspielen, langsam durchrollen, wiederholen", no scrollbar).
  // The list is rendered twice; a rAF loop drifts scrollLeft and folds back by one list width, so the seam
  // never shows. Hover, focus or an arrow click pauses the drift briefly; swipe on phones still works.
  const holdUntil = useRef(0)
  const go = (dir: number) => {
    markUsed()
    const track = trackRef.current
    if (!track) return
    const step = (cardRefs.current[1]?.offsetLeft ?? 320) - (cardRefs.current[0]?.offsetLeft ?? 0)
    holdUntil.current = performance.now() + 900
    if (loop) {
      const half = (cardRefs.current[n]?.offsetLeft ?? 0) - (cardRefs.current[0]?.offsetLeft ?? 0)
      if (dir < 0 && track.scrollLeft < step) track.scrollLeft += half
    }
    track.scrollBy({ left: step * dir, behavior: reduced ? 'auto' : 'smooth' })
  }

  useEffect(() => {
    if (!loop) return
    const track = trackRef.current
    if (!track) return
    const SPEED = 28 // px per second
    let pos = track.scrollLeft, written = -1, last = performance.now(), raf = 0
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64) / 1000
      last = now
      // Only touch scrollLeft while the ribbon drifts on its own. Writing it every frame while paused swallowed
      // small touchpad steps (< 1 px per frame), so the ribbon felt stuck under the pointer (Simeon 22.11.2026).
      const drifting = !paused && !document.hidden && now > holdUntil.current
      if (!drifting || Math.abs(track.scrollLeft - written) > 1) pos = track.scrollLeft // visitor swiped or an arrow scrolled
      const half = (cardRefs.current[n]?.offsetLeft ?? 0) - (cardRefs.current[0]?.offsetLeft ?? 0)
      if (drifting) pos += SPEED * dt
      if (half > 0 && pos >= half) pos -= half
      if (half > 0 && pos < 0) pos += half
      if (drifting || Math.abs(track.scrollLeft - pos) > 1) { track.scrollLeft = pos; written = track.scrollLeft }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [loop, n, paused])

  const arrowSize = phone ? 36 : 44
  const arrowStyle: React.CSSProperties = {
    width: arrowSize, height: arrowSize, borderRadius: '50%', border: '1px solid rgba(0,245,196,0.3)',
    background: 'var(--bg2)', color: 'var(--accent-text)', fontSize: phone ? 'var(--fs-body)' : 'var(--fs-lead)', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, alignSelf: 'center',
  }
  const showArrows = n > perView

  return (
    <section id="research-library" style={{ padding: '24px 0 0' }}>
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Reveal>
          <h2 className="rfi-section-h2" style={{ marginBottom: 12 }}>{TX.heading[locale]}</h2>
        </Reveal>
        <Reveal delay={1}>
          <p style={{ color: 'var(--text)', fontSize: 'var(--fs-lead)', marginBottom: 40, maxWidth: 760 }}>{TX.subheading[locale]}</p>
        </Reveal>
      </div>
      <Reveal delay={1}>
        <div style={{ display: 'flex', alignItems: 'center', gap: phone ? 0 : 16, ...rowStyle }}>
          {showArrows && !phone && <button onClick={() => go(-1)} aria-label={TX.prev[locale]} style={arrowStyle}>&larr;</button>}
          <div
            style={{ overflowX: 'hidden', overflowY: 'visible', flex: 1, minWidth: 0 }}
            onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
          >
            <div
              ref={trackRef}
              className="rfi-no-scrollbar"
              style={{ display: 'flex', gap: 20, overflowX: 'auto', overflowY: 'visible', WebkitOverflowScrolling: 'touch', padding: '8px 4px 4px' }}
            >
              {(loop ? [...docs, ...docs] : docs).map((doc, i) => (
                <div key={`${doc.slug}-${i}`} ref={el => { cardRefs.current[i] = el; if (el) el.inert = i >= n }} aria-hidden={i >= n || undefined} style={{
                  flex: `0 0 ${cardBasis}`, minWidth: 0, boxSizing: 'border-box', display: 'flex',
                  transition: 'opacity 0.5s cubic-bezier(0.16,1,0.3,1), transform 0.5s cubic-bezier(0.16,1,0.3,1)',
                }}>
                  <DocCard doc={doc} onOpen={onOpen} />
                </div>
              ))}
            </div>
          </div>
          {showArrows && !phone && <button onClick={() => go(1)} aria-label={TX.next[locale]} style={arrowStyle}>&rarr;</button>}
        </div>
        {showArrows && phone && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 12 }}>
            <button onClick={() => go(-1)} aria-label={TX.prev[locale]} style={arrowStyle}>&larr;</button>
            <button onClick={() => go(1)} aria-label={TX.next[locale]} style={arrowStyle}>&rarr;</button>
          </div>
        )}
      </Reveal>
    </section>
  )
}

function DocShare({ doc, locale }: { doc: ResearchDoc; locale: Locale }) {
  return <ShareMenu url={docPageUrl(doc)} title={`${doc.title[locale]} – RFI-IRFOS`} label={TX.share[locale]} locale={locale} />
}

// Modal: same carbon chrome as the Evidence report modal. `slug` null = closed.
export function ResearchDocModal({ slug, onClose, h1 }: { slug: string | null; onClose: () => void; h1?: boolean }) {
  const { locale } = useLocale()
  const mobile = useMobile()
  const exit = useModalExit(slug)
  useEffect(() => {
    if (!slug) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [slug, onClose])
  const doc = getResearchDoc(exit.rendered)
  if (!exit.rendered || !doc) return null
  const pdf = docPdfUrl(doc)
  const doi = docDoiUrl(doc)
  const data = docDataUrl(doc)
  return (
    <div className={`rfi-modal-backdrop${exit.closing ? ' rfi-modal-backdrop-out' : ''}`} onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(4,4,7,0.7)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className={`rfi-modal-panel${exit.closing ? ' rfi-modal-panel-out' : ''}`} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={doc.title[locale]} style={{
        // Big reading window (Simeon 22.11.2026: reports looked tiny): up to 1280 px wide and almost the full screen height.
        // html carries zoom 0.9, so vh resolves 10 % smaller here; dividing by 0.9 gives back the real screen height.
        width: 'min(100%, 1280px)', height: 'calc(96vh / 0.9 - 2rem)', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        background: 'linear-gradient(155deg, #17171d 0%, #0a0a0c 28%, #050506 52%, #131319 76%, #08080a 100%), repeating-linear-gradient(112deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 3px)',
        backgroundBlendMode: 'overlay',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), inset 0 0 50px rgba(0,0,0,0.55), 0 20px 60px rgba(0,0,0,0.65)',
        border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)', gap: 8 }}>
          <span style={{ fontSize: 'var(--fs-label)', color: TEAL, marginRight: 4 }}>{TX.modalLabel[locale]}</span>
          {doi && <a href={doi} target="_blank" rel="noopener noreferrer" onClick={() => beacon('research_doc_doi:' + doc.slug)}
            className="doc-meta-link" title="DOI"><IconExternalLink size={13} stroke={2} aria-hidden="true" />{TX.doi[locale]}</a>}
          {data && <a href={data} target="_blank" rel="noopener noreferrer" onClick={() => beacon('research_doc_data:' + doc.slug)}
            className="doc-meta-link" title="Zenodo"><IconDatabase size={13} stroke={2} aria-hidden="true" />{TX.data[locale]}</a>}
          <DocShare doc={doc} locale={locale} />
          <button onClick={onClose} aria-label={TX.close[locale]} style={{ background: 'none', border: 'none', color: '#8a8aa0', cursor: 'pointer', fontSize: 'var(--fs-lead)', lineHeight: 'var(--lh-tight)', padding: '9px 11px' }}>&#x2715;</button>
        </div>
        <div style={{ padding: '14px 20px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 6, maxHeight: '34%', overflowY: 'auto' }}>
          <span style={{ fontSize: 'var(--fs-label)', fontWeight: 700, color: TEAL }}>
            {TX.kind[doc.kind][locale]} · {fmtDate(doc.date, locale)}{doc.pages ? ` · ${doc.pages} ${locale === 'de' ? 'Seiten' : 'pages'}` : ''}{doc.doi ? ` · DOI ${doc.doi}` : ''}
          </span>
          {h1
            ? <h1 style={{ margin: 0, fontWeight: 900, fontSize: 'var(--fs-lead)', lineHeight: 'var(--lh-tight)', color: '#f2f2f7' }}>{doc.title[locale]}</h1>
            : <div style={{ fontWeight: 900, fontSize: 'var(--fs-lead)', lineHeight: 'var(--lh-tight)', color: '#f2f2f7' }}>{doc.title[locale]}</div>}
          <p style={{ margin: 0, color: '#c4c4d6', fontSize: 'var(--fs-small)', lineHeight: 'var(--lh-body)' }}>{doc.blurb[locale]}</p>
        </div>
        {mobile ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: '32px 24px', textAlign: 'center' }}>
            <p style={{ color: '#a0a0b8', fontSize: 'var(--fs-small)', lineHeight: 'var(--lh-body)', margin: 0, maxWidth: 320 }}>{TX.mobileHint[locale]}</p>
            <a href={pdf} target="_blank" rel="noopener noreferrer" onClick={() => beacon('research_doc_mobile_open:' + doc.slug)}
              className="fx-cta-glass" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none', fontWeight: 700, fontSize: 'var(--fs-small)', padding: '11px 20px', borderRadius: 8, letterSpacing: '0.02em' }}>
              {TX.mobileOpen[locale]}
            </a>
          </div>
        ) : (
          <iframe src={pdf + '#view=FitH'} style={{ flex: 1, border: 'none', width: '100%' }} title={TX.iframeTitle[locale]} />
        )}
      </div>
    </div>
  )
}
