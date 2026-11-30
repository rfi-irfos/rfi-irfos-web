import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { PublicSite } from './components/PublicSite'
import { PageScrollbar } from './components/PageScrollbar'
import { LocaleProvider } from './hooks/useLocale'
import { EN } from './content/en'
import { DE } from './content/de'
import { LANDING_SLUGS } from './components/landingSlugs'
import { NotFoundNotice, CheckoutReturnNotice } from './components/FunnelNotice'
import './App.css'
import { RESEARCH_DOC_SLUGS } from './lib/researchLibrary'

// Lazy-loaded: legal pages are a secondary route homepage visitors never hit, so there's
// no reason to make them download this bundle too. PublicSite stays a direct import since
// it's what the overwhelming majority of visits actually need - no extra round-trip for
// the common case.
const LegalPage = lazy(() => import('./components/LegalPage').then(m => ({ default: m.LegalPage })))

// The four search-facing landing pages (2026-10-31, buyer-term sweep: app-security-audit,
// gdpr-app-audit, nis2-software-vendors, app-tracker-sdk-check - content in
// components/landingPages.ts) ride the same standalone-route path as the legal pages:
// LegalPage renders them inside its shell, prerender.mjs lists them in ROUTES + LOCALIZED_ROUTES.
const LEGAL_SLUGS = ['impressum', 'datenschutz', 'agb', 'security', 'standards', 'team', 'methodology', 'transparency', 'faq']
// Service pages (2026-11-22, Zabih + Simeon): no longer inside LegalPage's glass card. They are a view of
// PublicSite like Data Solutions, with the site's own nav and footer. Same prerendered routes as before.
function getLandingSlug() {
  const p = pathSlug()
  return (LANDING_SLUGS as readonly string[]).includes(p) ? (p as typeof LANDING_SLUGS[number]) : null
}
// View ids that also get a real, crawlable URL in addition to their homepage hash.
// The legacy section slugs remain accepted so existing links do not break while
// the public shell is reorganised into Home / World Model / Data Solutions /
// Evidence / Access views. 'systems'/'projects' dropped from primary nav
// (live feedback 2026-08-31: redundant with the footer's own repo directory) -
// old bookmarks to those URLs still resolve gracefully, just to the homepage.
const SECTION_SLUGS = ['services', 'world-model', 'squad', 'evidence', 'data-solutions', 'datasets', 'access', 'submit', 'research', 'track-record', 'pricing']

// /de/<route> is the same app route in German (real crawlable German URLs,
// 2026-10-24 language-architecture work): the prefix only decides the initial
// locale, every slug/section lookup below runs on the prefix-stripped path.
function isDePath() {
  return /^\/de(\/|$)/.test(window.location.pathname)
}

function appPathname() {
  return window.location.pathname.replace(/^\/de(?=\/|$)/, '') || '/'
}

function pathSlug() {
  return appPathname().replace(/^\/|\/$/g, '')
}

function getSlug() {
  const h = window.location.hash
  if (h.startsWith('#p/')) return h.slice(3)
  const p = pathSlug()
  return LEGAL_SLUGS.includes(p) ? p : null
}

function getSectionFocus() {
  const p = pathSlug()
  // /services/<area>/ (Services hub, 23.11.2026) carries its area as a second path segment.
  return SECTION_SLUGS.includes(p) || /^services\/[a-z-]+$/.test(p) ? p : null
}

// rfi-irfos.com/?report=<slug> (e.g. a link out of a closure email) always means "take me
// to the ledger and open this report" regardless of what path it landed on - so a report
// param overrides whatever pathSlug() would otherwise have picked as the section focus.
// Read once on mount alongside sectionFocus, same reasoning: this is a landing decision,
// not something later in-page nav should re-trigger.
function getReportSlug() {
  return new URLSearchParams(window.location.search).get('report')
}

// rfi-irfos.com/evidence/<slug>/ (2026-09-25 crawlability sweep) - each published
// disclosure report's own real, crawlable, indexable URL, one path segment below
// /evidence/ itself. Resolves to exactly the same landing as the older ?report=
// query form (open the ledger with that report's modal already showing) - this
// only adds a second, real-path way to reach the identical state, it doesn't
// replace the query form (existing closure-email links keep working unchanged).
// Shape-validated here; the real existence check against REPORT_URL_BY_SLUG now
// happens in PublicSite's deep-link effect, after the lazily-loaded TrackRecord
// chunk arrives (2026-10-24 performance sweep - importing the registry here
// statically dragged the full 1.5MB ledger into the entry bundle). An
// unknown/typo'd slug still falls through to the normal /evidence/ ledger
// landing: the effect simply finds no URL and opens no modal.
// /research/<slug>/: one document of the research library (impact report, papers). Same
// landing as /research/ with that document's PDF modal already open.
function getResearchDocSlug() {
  const seg = appPathname().split('/').filter(Boolean)
  if (seg.length === 2 && seg[0] === 'research' && RESEARCH_DOC_SLUGS.includes(seg[1])) return seg[1]
  return null
}

function getEvidencePathReportSlug() {
  const seg = appPathname().split('/').filter(Boolean)
  if (seg.length === 2 && seg[0] === 'evidence' && /^[a-z0-9][a-z0-9._-]*$/.test(seg[1])) return seg[1]
  return null
}

// 2026-10-31 (Lighthouse round 19): a dead URL (typo, old mail link, removed page) got a
// correct 404 status from the backend, but the body is the homepage snapshot, so a visitor
// saw the homepage with no hint they had landed wrong. Every real route is prerendered
// with its own canonical; only the backend's not-found fallback serves the root snapshot
// (canonical = bare origin) at another path. Read once at module load, before React
// rewrites <head>. Legacy section slugs (/pricing, /track-record, ...) are handled by the
// app itself and stay excluded.
// navigator.webdriver: prerender.mjs (Playwright) also boots every route from the root
// snapshot, the notice must never be baked into a prerendered page (gated in check-dist-seo).
const SERVED_NOT_FOUND = import.meta.env.PROD && !navigator.webdriver && appPathname() !== '/' && !getSectionFocus() && !getLandingSlug()
  && document.querySelector('link[rel="canonical"]')?.getAttribute('href') === 'https://rfi-irfos.com'

export default function App() {
  const [slug, setSlug] = useState(getSlug)
  // Read once on mount, not reactive to hashchange - a direct-path landing like
  // /pricing decides the initial scroll target and meta tags, the homepage's own
  // #hash nav clicks are unrelated native browser scrolling, not a slug change.
  const [reportSlug] = useState(() => getReportSlug() || getEvidencePathReportSlug())
  const [docSlug] = useState(getResearchDocSlug)
  // Reactive since 2026-11-22 (Simeon, "die sind alle tot"): footer service links navigate client-side
  // (pushState + popstate), and a read-once slug left the URL on /penetration-testing/ while the page
  // kept showing the previous service. onNav below now updates it like the legal-page slug.
  const [landingSlug, setLandingSlug] = useState(getLandingSlug)
  const [sectionFocus] = useState(() => reportSlug ? 'track-record' : docSlug ? 'research' : getSectionFocus())
  // Landing on a /de/ URL wins over any saved locale preference - the URL names the
  // language the visitor (or crawler) explicitly asked for.
  const [initialLocale] = useState(() => isDePath() ? ('de' as const) : undefined)

  useEffect(() => {
    // Take over scroll restoration ourselves so the browser's own (which fires
    // on popstate, i.e. the real back/forward buttons) can't race the manual
    // restore below and snap the page to the wrong spot.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    const onNav = () => { setSlug(getSlug()); setLandingSlug(getLandingSlug()) }
    window.addEventListener('hashchange', onNav)
    // popstate also covers the real back/forward buttons AND the manual
    // `history.pushState` + dispatched PopStateEvent that LegalPage's
    // quicklinks/back-link now use (2026-08-19, live feedback: clicking a
    // legal-page link was a full browser reload, "das ist nicht clean, das
    // ist increment" - pushState changes the URL without a reload, this
    // listener is what turns that URL change into an actual slug update).
    window.addEventListener('popstate', onNav)
    return () => {
      window.removeEventListener('hashchange', onNav)
      window.removeEventListener('popstate', onNav)
    }
  }, [])

  // Legal pages are a separate route — jump to top when entering one. Leaving
  // one always lands at the BOTTOM of the homepage (2026-08-19, live feedback:
  // "anywhere nav back out back at the BOTTOM"), not wherever the visitor
  // happened to be scrolled to before - every legal-page link lives in the
  // footer, so landing back at the footer is the natural round trip
  // regardless of whether this page load ever had a homepage scroll position
  // to remember in the first place (a direct /impressum bookmark never did).
  //
  // CRITICAL BUG FIXED same day: this effect depends on [slug] and `slug`
  // starts out null on a completely fresh homepage load - with no guard, that
  // counted as "leaving a legal page" on EVERY first visit, and every visitor
  // landed at the bottom of the page instead of the top, skipping the cookie
  // banner and everything else along the way ("jeder der auf die startseite
  // kommt landet sofort unten"). A ref remembers the previous slug so the
  // bottom-scroll only fires on a genuine truthy -> null transition, never on
  // initial mount (where there is no previous slug to have left).
  const prevSlug = useRef(slug)
  useEffect(() => {
    if (slug) { window.scrollTo(0, 0); prevSlug.current = slug; return }
    if (prevSlug.current) {
      // requestAnimationFrame so this runs after PublicSite has actually
      // painted - document.body.scrollHeight read on the same tick as mount
      // can still reflect the previous (or empty) DOM.
      requestAnimationFrame(() => window.scrollTo(0, document.body.scrollHeight))
      // BUG FIXED 2026-08-19: LegalPage sets document.title/description to its
      // own page's meta on the way in, but nothing ever set it back on the way
      // out - harmless while every legal-page exit was a full reload (a fresh
      // document load re-reads index.html's own <title>), but now that exits
      // are client-side (the pushState fix above), the tab kept showing e.g.
      // "Standards & Compliance" back on the homepage ("wieso zur hölle steht
      // im browsertab... standards und compliance, und nicht rethink the
      // obvious"). Reset to index.html's own defaults here - PublicSite's own
      // effect (initialSection-driven) still overrides this correctly for a
      // direct /pricing-style landing, since that path never sets prevSlug.
      const home = isDePath() ? DE.meta : EN.meta
      document.title = home.title
      document.querySelector('meta[name="description"]')?.setAttribute('content', home.description)
    }
    prevSlug.current = slug
  }, [slug])

  // LegalPage now shares the same LocaleProvider/localStorage key as PublicSite
  // (2026-08-18) - every legal/reference page got a real German translation
  // except Team (2026-08-19: Security/Standards/Methodology closed the gap
  // Impressum/Datenschutz/AGB left open) - the DE/EN toggle reaches this
  // route the same way it reaches the homepage.
  if (slug) return <LocaleProvider initialLocale={initialLocale}><Suspense fallback={null}><LegalPage slug={slug} /></Suspense><PageScrollbar /></LocaleProvider>
  return <LocaleProvider initialLocale={initialLocale}><PublicSite initialSection={sectionFocus} initialReportSlug={reportSlug} initialDocSlug={docSlug} initialLanding={landingSlug} />{SERVED_NOT_FOUND && <NotFoundNotice />}<CheckoutReturnNotice /><PageScrollbar /></LocaleProvider>
}
