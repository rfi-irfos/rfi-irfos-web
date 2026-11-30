import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense, type MouseEvent as ReactMouseEvent } from 'react'
import { AgentConnectSection } from './sections/AgentConnect'
import { IconMoodSmile, IconCheck } from '@tabler/icons-react'
import { useTheme, type Theme } from '../hooks/useTheme'
import { LoginPreview } from './LoginPreview'
import { ManagedSocModal } from './sections/ManagedSocModal'
import { useLocale, type Locale, LOCALES } from '../hooks/useLocale'
import { localeHref, altLocaleHref, localeLinkClick, DE_ROUTES } from '../lib/localeHref'
import type { Content } from '../content/en'
import { TEAL, useMobile, useFormAbandonment, beacon, attributionParams, LIGHTHOUSE_BEACON, ModalTierBody, revealSuppressed, useModalExit } from './sections/shared'
import { HeroSection } from './sections/Hero'
import { ResearchSection } from './sections/Research'
import { ResearchDocModal } from './sections/ResearchLibrary'
import { getResearchDoc, docPageUrl, docPdfUrl, docDoiUrl } from '../lib/researchLibrary'
// TrackRecord.tsx (the full AUDIT_META ledger, ~1.5MB of source) and Proof.tsx
// (which statically imports it) are loaded on demand instead of statically:
// they were the main bundle's single largest member, taxing every page view
// with data only the evidence view uses (2026-10-24 performance sweep,
// Lighthouse mobile baseline 35). Vite emits them as one shared async chunk.
type TrackRecordModule = typeof import('./sections/TrackRecord')
type ProofModule = typeof import('./sections/Proof')
import { NavMegaMenu, type MegaMenuKey } from './NavMegaMenu'
import { ServicesHubSection, HUB_COPY, serviceGroupFromSection, type ServiceGroupId } from './sections/ServicesHub'
import { ScrollSpine } from './sections/Spine'
import { AppPrivacySection } from './sections/AppPrivacy'
import { IntegrationsSection } from './sections/Integrations'
import { WorldModelSection } from './sections/WorldModel'
import { SquadSection } from './sections/Squad'
import { PricingSection } from './sections/Pricing'
import { DataSolutionsSection } from './sections/DataSolutions'
import type { LandingSlug } from './landingSlugs'
// Service pages (2026-11-22): the copy in landingPages.ts is ~140 KB, so the body loads with its own chunk.
const LandingBody = lazy(() => import('./LandingPage').then(m => ({ default: m.LandingBody })))
import { CoopPartnersSection } from './sections/CoopPartners'
import { SubmitSection, type TipForm } from './sections/Submit'
import { ZONE_ORDER, ZONE_LABELS, SYSTEMS } from '../content/systems'
import { SystemCardModal } from './sections/SystemCardModal'
import { RFI_REPOS, SIMEON_REPOS, CRATES, CRATES_IO_PROFILE } from '../content/repos'
import reportPackages from '../content/reportPackages.json'
import { reportSeo } from '../lib/reportSeo'
import { MobileTabBar } from './MobileTabBar'
import { InstallPrompt } from './InstallPrompt'
import { FailToast } from './FailToast'
import { upsertJsonLd, breadcrumbJsonLd, reportBreadcrumbJsonLd, reportArticleJsonLd, squadServiceJsonLd, accessOfferCatalogJsonLd } from '../lib/structuredData'
import { adClickId } from '../lib/adClick'
import { demoCodeFromUrl } from '../lib/demoCode'

// Footer's overflow repo/crate directory (2026-08-15) is rendered as literal
// grid-column chunks, not CSS column-count, so it lines up as flat siblings
// with the System Card zones - "alles soll in einer Linie sein, spaltenweise
// wie ne Excel." Split once at module scope (static input, no need to
// recompute per render).
function splitIntoColumns<T>(items: T[], columns: number): T[][] {
  const size = Math.ceil(items.length / columns)
  return Array.from({ length: columns }, (_, i) => items.slice(i * size, (i + 1) * size)).filter(c => c.length > 0)
}
const FOOTER_REPO_COLUMNS = splitIntoColumns([...RFI_REPOS, ...SIMEON_REPOS], 4)
const FOOTER_CRATE_COLUMNS = splitIntoColumns(CRATES, 2)

// Zones are wildly uneven: Foundation carries ~20 systems while World Model
// carries one, so a strict column-per-zone left Foundation running far below
// every neighbouring column and dragging the footer's height with it (live
// feedback 2026-08-16: "wir müssen die foundation repos auch in zwei spalten
// schreiben"). Foundation therefore gets two grid columns, everything else
// keeps one. Column COUNT per zone is data, not a special case in the JSX, so
// a future zone that outgrows its column only changes this map.
const ZONE_COLUMNS: Record<string, number> = { foundation: 2 }
const zoneCols = (zone: string) => ZONE_COLUMNS[zone] ?? 1
// Where each zone's first grid column sits, 1-based, accounting for the zones
// before it that take more than one column.
const ZONE_COL_START: Record<string, number> = (() => {
  let next = 1
  const out: Record<string, number> = {}
  for (const z of ZONE_ORDER) { out[z] = next; next += zoneCols(z) }
  return out
})()
const ZONE_TOTAL_COLUMNS = ZONE_ORDER.reduce((n, z) => n + zoneCols(z), 0)

export const FAQ_COPY = {
  en: {
    title: 'Questions worth answering',
    items: [
      ['Who are we, and what do we do?', 'We are an IT security provider in Graz with seven people and a large in-house fleet of software agents written in Rust. Our registered trade (GISA 39261441) delivers every service, while the RFI-IRFOS research association behind it, founded in 2020, develops the technology and turns market-ready research into ventures of their own.'],
      ['What are an agent, an LLM, and a world model?', 'An LLM is the part that understands and generates language. An agent is software that uses a model, tools, and observations to get something done. A world model is its working picture of what exists, what changed, and what might happen next.'],
      ['What do we actually build?', 'We build a data warehouse, agent environments, evaluation tools, and security research that make complex AI systems testable and useful. Our stack combines Rust and Axum services, a SQL bridge, and ternary-logic components.'],
      ['How do you handle private or personal data?', 'We agree the rules with you first, remove personal information where needed, keep credentials separated, and record what happened. Your private corpus stays private unless you explicitly approve something else.'],
      ['What will RFI-IRFOS never build or negotiate?', 'Human rights are not a trade-off. We do not run social-engineering operations or build mass-surveillance systems for military, government, or private clients. Some requests are simply outside our boundary.'],
      ['What does whitebox, explainable-by-design mean?', 'The system should be able to show where an answer came from, what happened between input and output, and how certain it is. Audit trails, provenance, human oversight, and clear explanations are built in from the start, with the EU AI Act Articles 13, 14, and 15 as design reference points.'],
    ],
  },
  de: {
    title: 'Fragen, die man beantworten sollte',
    items: [
      ['Wer sind wir, und was machen wir?', 'Wir sind ein IT-Sicherheitsdienstleister in Graz mit sieben Leuten und einer großen eigenen Flotte von Software-Agenten in Rust. Sämtliche Leistungen erbringt unser Gewerbe (GISA 39261441), während der 2020 gegründete Forschungsverein RFI-IRFOS als Träger die Technologie entwickelt und marktreife Forschung in eigene Ventures überführt.'],
      ['Was sind Agent, LLM und World Model?', 'Ein LLM erzeugt und interpretiert Sprache. Ein Agent nutzt ein Modell, um mit Werkzeugen, Beobachtungen und Aktionen ein Ziel zu verfolgen. Ein World Model hält ein strukturiertes, veränderliches Bild von Entitäten, Ursachen und Unsicherheit bereit, damit Handlungen an der Realität geprüft werden können.'],
      ['Was bauen wir?', 'Wir bauen ein Data Warehouse, Agentenumgebungen, Evaluationssuiten sowie Security- und Privacy-Forschung auf einem Rust/Axum-Backend mit SQL-Brücke und ternären Logik-Komponenten.'],
      ['Wie geht ihr mit privaten oder personenbezogenen Daten um?', 'Wir arbeiten mit einem freigegebenen Datenverarbeitungsplan, bereinigen PII wo nötig, isolieren Zugangsdaten und halten Umgebungen versioniert und auditierbar. Die genaue Grenze wird vor Produktionsbeginn vereinbart.'],
      ['Was werden wir niemals bauen oder verhandeln?', 'Menschenrechte sind keine Verhandlungsmasse. Wir führen keine Social-Engineering-Operationen durch und bauen keine Systeme für Massenüberwachung, weder für Militär, Behörden noch private Auftraggeber. Technische Machbarkeit überschreibt diese Grenze nicht.'],
      ['Was bedeutet Whitebox und Explainability by Design?', 'Audit-Trails, Provenienz, Entscheidungskontext und Unsicherheit sind im Stack vorgesehen. Unsere Systeme orientieren sich an den Anforderungen an Erklärbarkeit und Nachvollziehbarkeit aus den Artikeln 13, 14 und 15 des EU AI Act; menschliche Aufsicht bleibt ausdrücklich verankert.'],
    ],
  },
} as const

export function FaqWidget({ locale }: { locale: Locale }) {
  const copy = FAQ_COPY[locale]
  return <section className="rfi-faq" aria-labelledby="rfi-faq-title">
    <div className="rfi-faq-inner">
      <h2 id="rfi-faq-title">{copy.title}</h2>
      <div className="rfi-faq-list">
        {copy.items.map(([question, answer]) => <details key={question} className="rfi-faq-item">
          <summary><span>{question}</span><span aria-hidden="true">+</span></summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </div>
  </section>
}

// Nav logo's EKG line. Was one fixed blip shape looping identically forever - "measuring
// the same heartbeat forever" per Simeon. A wider multi-beat path was tried and reverted
// (he wanted the original short length/duration back, just varied). A bezier P-QRS-T
// version was tried (real ECG morphology, smooth P/T waves) and reverted same day - live
// feedback: "looks terrible, not like a heartbeat anymore but like a strange appendix".
// Back to straight-line polyline points (the classic minimal heart-rate-monitor icon
// shape: flat, small bump, flat, sharp spike, flat, bigger bump, flat).
// Redone 2026-08-19 (live feedback: the first 13-variant pass only jittered
// individual point coordinates by 1-3px, which reads as noise on the same
// shape rather than 13 actually distinct heartbeats - "didn't mean one line
// get 13 random shits"). Each entry below is a structurally different
// pattern - different number of bumps/spikes, different order, different
// composition - not a numeric variation of the others, while every one still
// reads as the classic flat/bump/spike/bump heart-rate-monitor silhouette.
// Width trimmed 40 -> 37 ("3px shorter").
const EKG_SHAPES = [
  '0,9 6,9 9,5 12,9 15,9 17,9 19,1 21,17 23,9 27,4 31,9 37,9',                                     // 1. classic: small bump, spike, big bump
  '0,9 15,9 17,9 19,1 21,17 23,9 27,4 31,9 37,9',                                                  // 2. no lead-in bump, spike straight into big bump
  '0,9 5,9 7,6 9,9 11,9 13,6 15,9 17,9 19,1 21,17 23,9 27,4 31,9 37,9',                              // 3. double small bump before the spike
  '0,9 3,9 5,1 7,17 9,9 13,9 28,9 32,4 37,9',                                                       // 4. spike fires early, long flat run to a late big bump
  '0,9 6,9 8,7 10,5 12,7 14,9 17,9 19,1 21,17 23,9 37,9',                                            // 5. wide rounded bump, spike, flat outro (no big bump)
  '0,9 12,9 14,1 16,17 18,9 20,2 22,16 24,9 37,9',                                                  // 6. twin spikes, no bumps at all
  '0,9 5,9 8,5 11,9 13,9 15,9 17,0 19,18 21,9 23,11 25,9 28,4 32,9 35,9 37,9',                        // 7. GLOW - richest pattern: bump, deep spike, recovery dip, big bump
  '0,9 17,9 19,2 21,16 23,9 37,9',                                                                  // 8. starkest minimal: one bare spike, nothing else
  '0,9 5,9 9,4 13,9 17,9 19,1 21,17 23,9 27,9 37,9',                                                 // 9. big bump BEFORE the spike (reversed order)
  '0,9 6,9 9,6 12,9 15,9 17,1 19,17 21,9 24,9 27,6 30,9 37,9',                                       // 10. symmetric: small bump, spike, small bump
  '0,9 5,9 7,6 9,9 12,9 14,6 16,9 19,9 21,6 23,9 37,9',                                              // 11. triple small notches, no spike, no big bump
  '0,9 4,9 6,5 8,9 10,9 12,1 14,17 16,9 18,4 20,9 37,9',                                             // 12. everything packed tight early, long flat tail
  '0,9 6,9 9,4 12,9 15,9 17,9 19,0 21,18 23,9 25,9 29,3 33,9 36,9 37,9',                              // 13. GLOW - archetypal full P-QRS-T silhouette, deepest spike
]
// Glow is deterministic now, not random ("number 7 and 13 makes it softly
// glow") - shapes at array index 6 and 12 (the 7th and 13th) always glow,
// every other shape never does.
const EKG_GLOW_INDICES = new Set([6, 12])
function EkgLine({ theme }: { theme: Theme }) {
  const [i, setI] = useState(0)
  // ACCENT here is local to PublicSite() (derived from theme) and out of scope for this
  // standalone component - same light-theme-contrast fix, computed independently.
  // theme comes in as a prop rather than its own useTheme() call - useTheme's state is
  // per-instance/local by design, so a second call here went stale on toggle the same
  // way Hero's did (see Hero.tsx HeroBackground comment).
  const accent = theme === 'light' ? '#0a7a5c' : TEAL
  const glow = EKG_GLOW_INDICES.has(i)
  return (
    <svg width="37" height="18" viewBox="0 0 37 18" fill="none" style={{ marginLeft: 4, flexShrink: 0, overflow: 'visible' }}>
      {/* Advances on the animation's own `animationend` event, not a parallel
          setInterval (fixed 2026-08-21, see the App.css comment on .ekg-line
          for why) - the CSS animation is now the single source of truth for
          timing, this just reacts once it's genuinely finished. */}
      <polyline key={i} className={glow ? 'ekg-line ekg-line-glow' : 'ekg-line'} points={EKG_SHAPES[i]}
        stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        onAnimationEnd={() => setI(p => (p + 1) % EKG_SHAPES.length)}
        style={glow ? { filter: `drop-shadow(0 0 2px ${accent}) drop-shadow(0 0 5px ${accent})` } : undefined} />
    </svg>
  )
}

// Labels shown in the locale toggle's title/aria text - deliberately each
// language's own name for itself ("English"/"Deutsch"), not translated
// through the content layer, since a language switcher naming languages in
// the CURRENTLY active language would be backwards (a German visitor should
// see "Switch to English", not a German translation of "English").
const LOCALE_LABEL: Record<Locale, string> = { en: 'English', de: 'Deutsch' }

// LocaleIcon glyph for the EN/DE toggle - same 38x38 ghost-button family as
// ThemeIcon below, but text-based (two-letter language code) rather than an
// SVG glyph, since there's no obvious universal icon for "language".
function LocaleIcon({ locale }: { locale: Locale }) {
  // Show the *target* language, not the current one — users expect the toggle
  // to say "click here to switch to Deutsch/English", not "you are already here".
  const target = LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length]
  return <span style={{ fontSize: 'var(--fs-label)', fontWeight: 700, letterSpacing: '0.02em' }}>{target.toUpperCase()}</span>
}

// Sun / Moon / Monitor glyphs for the theme toggle - icon-only reads at a glance and
// avoids the light-theme "LIGHT" label going low-contrast against its own selected pill.
function ThemeIcon({ t }: { t: 'light' | 'dark' | 'hc' }) {
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  if (t === 'light') return (
    <svg {...common}><circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>
  )
  if (t === 'dark') return (
    <svg {...common}><path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z" /></svg>
  )
  return (
    <svg {...common}><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M8 20h8M12 16v4" /></svg>
  )
}

// Official profiles, shown as an icon row above the copyright line (Simeon 2026-11-10,
// Lighthouse 2.0: maximum visibility, and every profile should link back to us).
// Stroke glyphs in the Feather family so they sit beside ThemeIcon without a second icon style.
// rel="me" lets the profile pages confirm the link back to the site.
const SOCIAL_PROFILES = [
  { key: 'linkedin' as const, label: 'LinkedIn', href: 'https://www.linkedin.com/company/rfi-irfos' },
  { key: 'youtube' as const, label: 'YouTube', href: 'https://www.youtube.com/@rfi-irfos-official' },
  { key: 'instagram' as const, label: 'Instagram', href: 'https://www.instagram.com/research_focus_institute/' },
  { key: 'facebook' as const, label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61596193894841' },
  { key: 'tiktok' as const, label: 'TikTok', href: 'https://www.tiktok.com/@rfiirfos.official' },
  { key: 'github' as const, label: 'GitHub', href: 'https://github.com/rfi-irfos' },
]

function SocialGlyph({ k }: { k: (typeof SOCIAL_PROFILES)[number]['key'] }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (k) {
    case 'linkedin': return (
      <svg {...common}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg>
    )
    case 'youtube': return (
      <svg {...common}><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" /><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" /></svg>
    )
    case 'instagram': return (
      <svg {...common}><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
    )
    case 'facebook': return (
      <svg {...common}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
    )
    case 'tiktok': return (
      <svg {...common}><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.3 2.6 2 4.4 5 4.7" /></svg>
    )
    case 'github': return (
      <svg {...common}><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" /></svg>
    )
  }
}

type PublicView = 'home' | 'services' | 'research' | 'world-model' | 'squad' | 'evidence' | 'data-solutions' | 'access' | 'service'

function viewForSection(section?: string | null): PublicView {
  if (section === 'services' || section?.startsWith('services/')) return 'services'
  if (section === 'research') return 'research'
  if (section === 'world-model') return 'world-model'
  if (section === 'squad') return 'squad'
  if (section === 'evidence' || section === 'track-record') return 'evidence'
  if (section === 'data-solutions' || section === 'datasets') return 'data-solutions'
  if (section === 'access' || section === 'pricing') return 'access'
  return 'home'
}

// Human Rights and Team both dropped from primary nav (website-repositioning plan
// M9 / Stage 0): Human Rights stays reachable via the footer's mission/company
// framing rather than competing for top-level attention against the actual
// services; Team moved to its own page (`#p/team`), linked from the footer's
// Company group - see the removed `<section id="team">` in this file.
// Hrefs only - labels come from the current locale's content object (t.nav.links)
// since NAV_LINKS itself sits above PublicSite() and can't call useLocale().
// Real absolute paths, not '#'-only in-page anchors (found 2026-09-05 via a
// discovery/crawlability sweep: an <a href="#world-model"> is invisible to a
// crawler's link graph inside a client-rendered SPA, so /world-model, /evidence,
// /data-solutions, /access were only ever discoverable via the sitemap, never via
// an actual internal link from the homepage - the single strongest orphaned-page
// class the sweep found). The onClick below still calls preventDefault + does the
// real client-side view switch, so this changes nothing about how a real click
// behaves - it only changes what a non-JS crawler parses out of the raw href.
// Evidence is no longer in the top bar (Simeon 18.11.2026); /evidence/ stays reachable from the footer's Research group and keeps its own page.
// Services between World Model and Access (Zabih + Simeon 23.11.2026).
const NAV_HREFS = [
  { key: 'squad' as const, href: '/squad/' },
  { key: 'worldModel' as const, href: '/world-model/' },
  { key: 'services' as const, href: '/services/' },
  { key: 'pricing' as const, href: '/access/' },
]

// Section-specific <title>/meta description for visitors (and crawlers) landing
// directly on a section's own URL (e.g. /pricing) instead of the homepage - pulled
// straight from each section's existing heading/dek text so it stays bilingual for
// free instead of needing a second, separately-maintained copy of the same copy.
function sectionMeta(t: Content, section: string, locale: 'en' | 'de' = 'en') {
  switch (section) {
    case 'research': return { title: `${t.research.heading} · RFI-IRFOS`, description: t.research.subheading }
    // world-model/squad/access: dedicated search-facing meta (2026-10-31, buyer-term pass) - the
    // heading-derived titles ("The Squad", "Priced in plain terms") and 450-520-char intro
    // descriptions (truncated in the SERP) said nothing a buyer searches for.
    case 'services': return t.meta.services
    case 'world-model': return t.meta.worldModel
    case 'squad': return t.meta.squad
    // Dedicated search-facing copy (see en.ts seoTitle comment): the heading-derived
    // title said nothing about what the page is, at 4.7k impressions and <1% CTR.
    case 'evidence':
    case 'track-record': return { title: t.trackRecord.seoTitle, description: t.trackRecord.seoDescription }
    case 'data-solutions':
    case 'datasets': return { title: t.meta.dataSolutions.title, description: t.meta.dataSolutions.description }
    case 'access':
    case 'pricing': return t.meta.access
    case 'submit': return { title: `${t.submit.heading} · RFI-IRFOS`, description: t.submit.paragraph }
    default: {
      const g = serviceGroupFromSection(section)
      if (!g) return null
      const [title, description] = HUB_COPY[locale].groups[g]
      return { title: `${title} · RFI-IRFOS`, description }
    }
  }
}

// Breadcrumb label + canonical path per real distinct view - keyed by `view`
// (already the canonical/alias-collapsed value from viewForSection) rather than by
// the raw initialSection slug, so /track-record, /datasets, /pricing land on the
// exact same breadcrumb as /evidence, /data-solutions, /access respectively. No
// entry for 'home': /submit canonicalizes to / (see prerender.mjs's
// CANONICAL_ALIAS), and a Home > Home breadcrumb has nothing to say.
const BREADCRUMB_BY_VIEW: Partial<Record<PublicView, { navKey: keyof Content['nav']['links']; path: string }>> = {
  'services': { navKey: 'services', path: '/services' },
  'research': { navKey: 'research', path: '/research' },
  'world-model': { navKey: 'worldModel', path: '/world-model' },
  'squad': { navKey: 'squad', path: '/squad' },
  'evidence': { navKey: 'trackRecord', path: '/evidence' },
  'data-solutions': { navKey: 'dataSolutions', path: '/data-solutions' },
  'access': { navKey: 'pricing', path: '/access' },
}

export function PublicSite({ initialSection, initialReportSlug, initialDocSlug, initialLanding }: { initialSection?: string | null; initialReportSlug?: string | null; initialDocSlug?: string | null; initialLanding?: LandingSlug | null } = {}) {
  const { locale, setLocale, t } = useLocale()
  // The popstate listener below is registered once; refs hand it the current text and language.
  const tRef = useRef(t)
  const localeRef = useRef(locale)
  useEffect(() => { tRef.current = t; localeRef.current = locale }, [t, locale])
  // /?login=open opens the customer portal window (not ?portal=: index.html reads any query starting with p as an encoded path) (link back from the Trust Center landing page, 2026-11-18). The parameter is removed on mount.
  const [socModalOpen, setSocModalOpen] = useState(false)
  const [earlyModalOpen, setEarlyModalOpen] = useState(false)
  // Service pages: "Noch Fragen?" opens the enquiry pop-up, labelled with the service (Simeon 2026-11-22).
  const [askLabel, setAskLabel] = useState<string | null>(null)
  // Hero Compliance button (Simeon 21.11.): the portal window in its compliance view.
  const [complianceOpen, setComplianceOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('login') === 'open')
  const NAV_LINKS = NAV_HREFS.map(n => ({ key: n.key, label: t.nav.links[n.key], href: n.href }))
  const [view, setView] = useState<PublicView>(() => initialLanding ? 'service' : viewForSection(initialSection))
  // Services hub: which area page is open (null = the overview). Follows the URL on back/forward.
  const [serviceGroup, setServiceGroup] = useState<ServiceGroupId | null>(() => serviceGroupFromSection(initialSection))
  useEffect(() => {
    // Every client-side link (hub tiles, footer, "See scope and price on Access") ends in pushState + popstate.
    // This listener used to follow only /services/…, so /access/, /world-model/ and the rest changed the URL
    // and left the page where it was (Simeon 30.11.2026). It now switches the view for every section path;
    // legal pages and service landings stay with App.tsx (slug, landingSlug), which reads the same event.
    const onPop = () => {
      const p = window.location.pathname.replace(/^\/de(?=\/|$)/, '').replace(/^\/|\/$/g, '')
      if (p === 'services' || p.startsWith('services/')) { setView('services'); setServiceGroup(serviceGroupFromSection(p)); return }
      const next = viewForSection(p)
      if (next !== 'home' || p === '') {
        setView(next)
        const meta = p ? sectionMeta(tRef.current, p, localeRef.current === 'de' ? 'de' : 'en') : tRef.current.meta
        if (meta) document.title = meta.title
        window.scrollTo({ top: 0 })
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  // Every link on the hub pages: real href for crawlers, client-side switch for visitors.
  function openServicePath(e: ReactMouseEvent, path: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    history.pushState(null, '', localeHref(path, locale))
    window.dispatchEvent(new PopStateEvent('popstate'))
    window.scrollTo({ top: 0 })
  }
  // A service page reached client-side (footer link, back/forward) switches the view and starts at the
  // top of the new page; leaving every service page (back to /) returns to the homepage view.
  // Adjusted during render (React's pattern for state that follows a prop); LandingBody scrolls to the top.
  const [prevLanding, setPrevLanding] = useState(initialLanding)
  if (prevLanding !== initialLanding) {
    setPrevLanding(initialLanding)
    setView(initialLanding ? 'service' : (view === 'service' ? viewForSection(null) : view))
  }
  // The chapter slide-in only plays on real view changes. On the first view it would fade
  // in content the prerendered snapshot already showed (Lighthouse round 24, mobile LCP).
  const firstView = useRef(view)
  const leftFirstView = useRef(false)
  if (view !== firstView.current) leftFirstView.current = true
  // View switch (R129): move focus to the new view so screen readers announce it once,
  // instead of aria-live on <main> reading the whole page aloud on every switch.
  useEffect(() => {
    if (!leftFirstView.current) return
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [view])
  // On-hover glass mega menu (live direction 2026-10-02: "on mouse hover so
  // dass man schneller navigieren und sich zurechtfinden kann", modeled on a
  // shared-panel reference mega menu). A short close delay, armed on leaving
  // either the nav row or the panel and cancelled on re-entering either one,
  // is what lets the mouse travel the small vertical gap between the nav
  // link and the panel below it without the panel closing mid-way.
  const [hoveredNavKey, setHoveredNavKey] = useState<MegaMenuKey | null>(null)
  const [navMenuAnchorX, setNavMenuAnchorX] = useState<number | null>(null)
  const navMenuCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // x is the hovered nav link's own horizontal center, in viewport px - the
  // panel positions itself under whichever link is actually hovered instead
  // of always centering on the nav row (bug report 2026-10-02: "muss
  // relativ richtig zur position im nav element angezeigt werden").
  function armNavMenuOpen(key: MegaMenuKey, x: number) {
    if (navMenuCloseTimer.current) clearTimeout(navMenuCloseTimer.current)
    setHoveredNavKey(key)
    setNavMenuAnchorX(x)
  }
  function armNavMenuStayOpen() {
    if (navMenuCloseTimer.current) clearTimeout(navMenuCloseTimer.current)
  }
  function armNavMenuClose() {
    if (navMenuCloseTimer.current) clearTimeout(navMenuCloseTimer.current)
    navMenuCloseTimer.current = setTimeout(() => setHoveredNavKey(null), 160)
  }

  // Landed on a section's own URL (crawler or external link, not an in-page nav
  // click) - set that section's meta tags and scroll to it once on mount.
  useEffect(() => {
    if (!initialSection) return
    const meta = sectionMeta(t, initialSection, locale === 'de' ? 'de' : 'en')
    if (meta) {
      document.title = meta.title
      document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
      // og:*/twitter:* never had their own per-route update (only document.title
      // and meta[name=description] did) - every non-home route's prerendered
      // output shipped the homepage's og:title/og:description regardless of
      // which page a link actually pointed at.
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', meta.title)
      document.querySelector('meta[property="og:description"]')?.setAttribute('content', meta.description)
      document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', meta.title)
      document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', meta.description)
    }
    const crumb = BREADCRUMB_BY_VIEW[viewForSection(initialSection)]
    if (crumb) {
      const prefix = locale === 'de' && DE_ROUTES.has(crumb.path) ? '/de' : ''
      upsertJsonLd('ld-breadcrumb', breadcrumbJsonLd(t.nav.links[crumb.navKey], `${prefix}${crumb.path}`))
    }
    if (meta && viewForSection(initialSection) === 'squad') {
      upsertJsonLd('ld-squad-service', squadServiceJsonLd(meta.description, locale === 'de' ? 'de' : 'en'))
    }
    if (viewForSection(initialSection) === 'access') {
      upsertJsonLd('ld-access-plans', accessOfferCatalogJsonLd(t.pricing.tiers, t.pricing.freeCard, locale === 'de' ? 'de' : 'en'))
    }
    if (initialSection === 'submit') {
      requestAnimationFrame(() => document.getElementById('submit')?.scrollIntoView({ block: 'start' }))
    }
    // DLT mails link to /#domain-check. createRoot replaces the prerendered DOM, so the
    // browser's own load-time hash jump can land on stale layout; jump again once the
    // live tree is mounted, and once more after lazy sections above it have settled.
    // Lighthouse round 58 (2026-10-31): the footer now links /#research instead of the
    // /research/ alias (canonical = home), so any in-page section id gets the same jump.
    const hashId = window.location.hash.slice(1)
    // Old bookmarks and shared links to /#research: the section moved to its own page.
    if (hashId === 'research' && viewForSection(initialSection) !== 'research') {
      setView('research')
      return
    }
    if (/^[a-z][a-z-]*$/.test(hashId)) {
      const jump = () => document.getElementById(hashId)?.scrollIntoView({ block: 'start' })
      requestAnimationFrame(jump)
      setTimeout(jump, 700)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Homepage itself (no section, no report): index.html statically ships the EN
  // title/description, which is wrong on /de/ (and for a saved-de visitor). One
  // mount-once write from the active locale's own meta keeps snapshot and client
  // consistent; EN writes the same values index.html already carries.
  useEffect(() => {
    if (initialSection || initialReportSlug || initialLanding) return
    document.title = t.meta.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', t.meta.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', t.meta.description)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function navigateTo(href: string) {
    // NAV_HREFS now passes real paths ('/world-model/'), while the two Submit
    // call sites below still pass the literal '#submit' - strip either form down
    // to the bare slug rather than assuming one fixed prefix.
    const target = href.replace(/^#|^\/|\/$/g, '')
    if (target === 'submit') {
      setView('home')
      window.history.replaceState(null, '', '#submit')
      requestAnimationFrame(() => document.getElementById('submit')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      return
    }
    const next = viewForSection(target)
    if (next === 'services') {
      history.pushState(null, '', localeHref(`/${target}/`, locale))
      window.dispatchEvent(new PopStateEvent('popstate'))
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    // A real path (Simeon 30.11.2026): '#squad' on top of /access/ left the address on the old page, so
    // sharing, reloading and the back button all led somewhere else. The popstate listener sets the view.
    if (next !== 'home') {
      history.pushState(null, '', localeHref(`/${target}/`, locale))
      window.dispatchEvent(new PopStateEvent('popstate'))
      return
    }
    setView(next)
    window.history.replaceState(null, '', `#${target}`)
    // Access used to jump straight to the offer card, skipping the heading
    // above it (2026-08-25). Reversed 2026-09-13, live direction: clicking
    // Access should land at the very top of the page like every other nav
    // link, heading (with its new eyebrow) visible first - falls through to
    // the same plain scroll-to-top every other nav link uses.
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  // Mega menu items can carry an in-page anchor on top of the path
  // ('/world-model/#wm-usecases') - navigateTo() itself only strips leading
  // '#'/'/' and a trailing '/', so an embedded '#' would survive into the
  // slug untouched and fail every viewForSection() match. Split the anchor
  // off here, navigate the base path first, then scroll to the anchor once
  // the target view has had a chance to mount (cross-view anchors need the
  // section component to render before its id exists in the DOM at all).
  function navigateToMegaMenuItem(href: string) {
    // Closing on click, not just on mouseleave, matters because a click
    // navigates to a new view without the mouse ever leaving the panel's
    // screen position - left open, the panel kept rendering at its old
    // anchorX/activeKey against the new page underneath it until a manual
    // refresh reset the component state (live bug report 2026-10-02: "die
    // dropdowns die bleiben nich an der richtigen stelle").
    if (navMenuCloseTimer.current) clearTimeout(navMenuCloseTimer.current)
    setHoveredNavKey(null)
    if (href === '#submit') { navigateTo('#submit'); return }
    const [path, hash] = href.split('#')
    navigateTo(path)
    if (hash) {
      setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 260)
    }
  }
  // Deep-link to one specific offer card on Access, distinct from navigateTo
  // above - that function deliberately always lands at the page top (reversed
  // 2026-08-25, live direction). This is a narrower, intentional exception:
  // Data Solutions' cross-link (2026-09-13) wants a visitor who already knows
  // they want the Data offer to land on that exact card, not scroll past it.
  function navigateToOffer(slug: string) {
    setView('access')
    window.history.replaceState(null, '', '#access')
    // Bug fixed 2026-09-19 (live report: Evidence's Security bridge CTA landed
    // on the Intelligence card instead of Security's). A single
    // requestAnimationFrame after setView() fires before Access' five-card
    // sticky stack (each card's height feeds the next one's scroll-linked
    // Reveal position) has actually committed and laid out - scrollIntoView
    // then reads stale/zero geometry and silently scrolls to nowhere, leaving
    // the page wherever the top-of-view Intelligence card already was.
    // Retrying across frames until the target element has real layout (a
    // non-zero height) makes this robust regardless of how many render passes
    // the new view needs, without hardcoding a guessed delay.
    let attempts = 0
    const tryScroll = () => {
      const el = document.getElementById(`pricing-${slug}`)
      if (el && el.getBoundingClientRect().height > 0) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      if (attempts++ < 30) requestAnimationFrame(tryScroll)
    }
    requestAnimationFrame(tryScroll)
  }
  function navigateHome() {
    setView('home')
    window.history.replaceState(null, '', '/')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const toggleLocale = () => setLocale(LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length])
  const [scrolled, setScrolled] = useState(false)
  // One consolidated contact/disclosure form (live feedback: two separate full
  // forms - a general "write to us" one and a security-tip one - stacked on the
  // page read as duplicated UI). `topic` added so it still covers every inquiry
  // type the old general form's Topic dropdown did; the disclosure-specific
  // fields (credit preference, lawful-basis attestation) stay, since those are
  // the compliance-relevant part and apply just as validly to any inquiry.
  const [tipForm, setTipForm] = useState<TipForm>({ topic: '', handle: '', email: '', target: '', credit: 'anonymous', finding: '', lawful: false, botcheck: '' })
  const [tipFormState, setTipFormState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  useFormAbandonment('submit_tip', tipForm, tipFormState)
  const ledgerRef = useRef<HTMLDivElement>(null)
  const [ledgerFired, setLedgerFired] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  // /evidence/<slug>/ landing: show only that report's ledger entries (and no Proof carousel) instead of
  // the whole ledger, see TrackRecordSection's focusTargets note. Cleared by the banner button, by any
  // search/filter use and by leaving the evidence view, so the normal ledger behaves exactly as before.
  // Starts null even for a /evidence/<slug>/ landing: the focus targets live in
  // the lazily-loaded TrackRecord module, so the deep-link effect below sets
  // them the moment that chunk arrives (same render pass the ledger first
  // appears in - a visitor can't see an unfocused ledger before that).
  const [reportFocus, setReportFocus] = useState<string[] | null>(null)
  const [activeStatus, setActiveStatus] = useState<string | null>(null)
  const [activeSev, setActiveSev] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<string>('elapsed-desc')
  const [openDD, setOpenDD] = useState<string | null>(null)
  useEffect(() => {
    if (searchQuery.trim() || activeStatus || activeSev) setReportFocus(null)
  }, [searchQuery, activeStatus, activeSev])
  // Shareable ledger search (Lighthouse R81, 2026-10-31): /evidence/?q=<name> opens the ledger
  // already filtered, so a mail or post can point a company at its own entries. Set after mount,
  // not in the useState initializer, so the prerendered markup and the first client render match.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q && q.trim()) setSearchQuery(q.trim().slice(0, 80))
  }, [])
  useEffect(() => {
    if (view !== 'evidence') setReportFocus(null)
  }, [view])
  // History / WARNING: on 2026-07-31 an earlier "performance fix" removed `now` while the ledger
  // still referenced it -> ReferenceError, blank production page. On 2026-10-31 `now` was removed
  // on purpose (ledger perf rebuild): the per-second state re-rendered the whole site. Live
  // countdowns now come from the shared clock in sections/ledgerClock.tsx (one setInterval, only
  // while a subscriber exists and the tab is visible); TrackRecordSection takes no `now` prop.
  // The ONLY remaining `now` readers are MoonPhase (own 60 s timer, TrackRecord.tsx) and the
  // unrelated Web-Audio local in PublicSite. Before reintroducing `now` anywhere: grep both files.
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null)
  // Failed checkout tier: shows the FailToast instead of a blocking browser alert (14.11.2026).
  const [checkoutFail, setCheckoutFail] = useState<string | null>(null)
  // Cards now show only tier/price/CTA - the full breakdown (what this tier actually
  // is) moved into this confirmation modal, shown above the B2B/ToS checkboxes, so
  // nothing gets lost by trimming the card itself.
  const [checkoutModal, setCheckoutModal]     = useState<{ key: string; tier: string; desc: string; price: string; delivery?: string; directUrl?: string; bullets?: readonly string[]; bring?: readonly string[]; mechanism?: readonly string[]; receive?: readonly string[] } | null>(null)
  const checkoutModalExit = useModalExit(checkoutModal)
  const openDoc = (slug: string) => {
    libReturnUrl.current = window.location.pathname.startsWith('/research/') && !window.location.pathname.replace(/^\/de/, '').startsWith('/research/') ? null : window.location.pathname + window.location.search + window.location.hash
    window.history.pushState(null, '', `/research/${slug}/`)
    setLibDoc(slug)
  }
  const closeDoc = () => {
    setLibDoc(null)
    window.history.replaceState(null, '', libReturnUrl.current ?? localeHref('/research/', locale))
  }
  // Landed on /research/<slug>/: per-document title, description and JSON-LD (same reason as the
  // evidence report pages, one indexable page per document instead of the generic Research meta).
  useEffect(() => {
    const doc = getResearchDoc(initialDocSlug)
    if (!doc) return
    const title = `${doc.title[locale]} | RFI-IRFOS`
    const description = doc.blurb[locale]
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title)
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description)
    upsertJsonLd('ld-research-doc', {
      '@context': 'https://schema.org',
      '@type': doc.kind === 'paper' ? 'ScholarlyArticle' : 'Report',
      headline: doc.title.en, description: doc.blurb.en, datePublished: doc.date, inLanguage: 'en',
      url: docPageUrl(doc),
      ...(doc.doi ? { identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: doc.doi }, sameAs: docDoiUrl(doc) } : {}),
      ...(doc.dataDoi ? { isBasedOn: { '@type': 'Dataset', name: `${doc.title.en.split('.')[0]}: data`, identifier: `https://doi.org/${doc.dataDoi}`, url: `https://doi.org/${doc.dataDoi}` } } : {}),
      author: { '@type': 'Organization', name: 'RFI-IRFOS', url: 'https://rfi-irfos.com' },
      encoding: { '@type': 'MediaObject', contentUrl: `https://rfi-irfos.com${docPdfUrl(doc)}`, encodingFormat: 'application/pdf' },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [reportModal, setReportModal]         = useState<string | null>(null)
  // Research library (slideshow under the Research areas): open document slug, null = closed.
  const [libDoc, setLibDoc]                   = useState<string | null>(initialDocSlug ?? null)
  const libReturnUrl                          = useRef<string | null>(null)
  // Delays each modal's actual unmount so its CSS exit animation can play -
  // see useModalExit (shared.tsx). Callers keep calling setXModal(null)
  // exactly as before; this only affects how long the closing modal stays
  // rendered and which class it wears while it does.
  const reportModalExit = useModalExit(reportModal)
  // rfi-irfos.com/?report=<slug> deep link (every closure email now points here instead of
  // a bare PDF, so the link actually lands back on the ledger entry it belongs to). App.tsx
  // already forced sectionFocus to 'track-record' for this case, so `view` is already
  // 'evidence' by the time this runs - this effect only has to resolve the slug and open
  // the modal, same one-time-on-mount pattern as the initialSection effect above.
  // Fetch the evidence chunk only when something can actually need it: the
  // evidence view itself, a report deep link, or an already-open report modal.
  const [evidenceMods, setEvidenceMods] = useState<{ tr: TrackRecordModule; proof: ProofModule } | null>(null)
  // Warm the evidence chunk (TrackRecord alone is ~1.4MB) in idle time after
  // first paint: the dynamic import below hits the module cache and the first
  // click on "Evidence" mounts instantly instead of stalling several seconds
  // on the network fetch (live feedback 2026-10-26, "saulangsam"). Initial
  // paint stays unaffected - this runs only once the main thread is idle.
  // Lighthouse round 24 (2026-10-31): the idle warm-up fired inside the page load on a
  // throttled phone, so the 520 KB chunk competed with the first paint. It now waits for
  // the first sign of a real visitor (touch, click, scroll, key), or 12 s at the latest.
  useEffect(() => {
    let done = false
    const events = ['pointerdown', 'scroll', 'keydown'] as const
    const warm = () => {
      if (done) return
      done = true
      events.forEach(ev => window.removeEventListener(ev, warm))
      window.clearTimeout(id)
      import('./sections/TrackRecord'); import('./sections/Proof')
    }
    events.forEach(ev => window.addEventListener(ev, warm, { once: true, passive: true }))
    const id = window.setTimeout(warm, 12000)
    return () => { done = true; events.forEach(ev => window.removeEventListener(ev, warm)); window.clearTimeout(id) }
  }, [])
  useEffect(() => {
    if (evidenceMods || (view !== 'evidence' && !initialReportSlug && !reportModal)) return
    let alive = true
    Promise.all([import('./sections/TrackRecord'), import('./sections/Proof')])
      .then(([tr, proof]) => { if (alive) setEvidenceMods({ tr, proof }) })
    return () => { alive = false }
  }, [view, reportModal, initialReportSlug, evidenceMods])

  useEffect(() => {
    if (!initialReportSlug || !evidenceMods) return
    const { REPORT_URL_BY_SLUG, REPORT_META_BY_SLUG } = evidenceMods.tr
    const url = REPORT_URL_BY_SLUG[initialReportSlug]
    if (!url) return
    setReportModal(url)
    setReportFocus(REPORT_META_BY_SLUG[initialReportSlug]?.targets ?? null)
    requestAnimationFrame(() => document.getElementById('evidence')?.scrollIntoView({ block: 'start' }))
    // Per-report <title>/meta description + JSON-LD (2026-09-25 crawlability sweep) -
    // landing directly on /evidence/<slug>/ (or the older ?report=<slug> form) used to
    // ship the generic /evidence/ page's own meta repeated identically for every one
    // of these ~160 report pages, which is useless-to-harmful for SEO (duplicate title/
    // description across every indexed report). REPORT_META_BY_SLUG carries the target
    // name(s) + dates already grouped by slug (see TrackRecord.tsx); this mirrors the
    // sectionMeta()/BREADCRUMB_BY_VIEW pattern the initialSection effect above already
    // uses for the coarser section-level routes.
    const meta = REPORT_META_BY_SLUG[initialReportSlug]
    if (meta) {
      const names = meta.targets.join(', ')
      // Package IDs, Schweregrad/Rechtsgrundlagen-Zahl und Titel-Regeln leben in lib/reportSeo.ts (A/B-Test seit 2026-10-31 beendet).
      const facts = evidenceMods.tr.getReportFacts(initialReportSlug)
      const { title, description } = reportSeo(initialReportSlug, names, {
        disclosure: meta.disclosure, resolved: meta.resolved, packages: reportPackages,
        severity: facts?.topSev ?? undefined, statutes: facts?.statuteCount,
      })
      document.title = title
      document.querySelector('meta[name="description"]')?.setAttribute('content', description)
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
      document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
      document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title)
      document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description)
      upsertJsonLd('ld-breadcrumb', reportBreadcrumbJsonLd(names, initialReportSlug, t.nav.links.trackRecord))
      upsertJsonLd('ld-report-article', reportArticleJsonLd({
        slug: initialReportSlug, targets: meta.targets, disclosure: meta.disclosure,
        resolved: meta.resolved, resolvedDate: meta.resolvedDate, description,
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evidenceMods])
  // Keep the URL's ?report= param in sync with whichever report is actually open, for
  // EVERY way the modal can change, not just the initial deep-link landing above: clicking
  // a different ledger row's PDF button while one is already open, clicking the Proof
  // carousel's report button, or closing the modal entirely. Without this, only the report
  // that was open on page load ever showed up in the address bar - every other report a
  // visitor opened from here left the URL pointing at the wrong (or no) report, so sharing
  // "the link I'm looking at" never worked except by accident, on the very first click.
  useEffect(() => {
    // An open modal implies the evidence chunk is loading; wait for it rather
    // than wrongly deleting ?report= below (the effect re-runs on arrival).
    if (reportModal && !evidenceMods) return
    const params = new URLSearchParams(window.location.search)
    // A /evidence/<slug>/ path landing (2026-09-25) already names the open report in
    // the path itself - skip appending the redundant ?report= for that one report
    // (still used for every other case: switching reports from within an already-open
    // ledger, or the older ?report= deep-link form on any other path).
    const pathSlugAlreadyMatches = reportModal && window.location.pathname.replace(/^\/|\/$/g, '') === `evidence/${evidenceMods!.tr.reportSlug(reportModal)}`
    if (reportModal && !pathSlugAlreadyMatches) params.set('report', evidenceMods!.tr.reportSlug(reportModal))
    else params.delete('report')
    const qs = params.toString()
    const next = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
    window.history.replaceState(null, '', next)
  }, [reportModal, evidenceMods])
  // Full plain-language writeup per ledger entry - the ledger row/cell only ever
  // summarizes (hover reveals the short "why it matters" line), this is where the
  // complete article-style explanation lives, opened by clicking the Intel cell.
  const [intelModal, setIntelModal]           = useState<{ target: string; market: string; sev: string; finding: string; headline?: string } | null>(null)
  const intelModalExit = useModalExit(intelModal)
  // Footer's zone-grouped system links open this instead of linking straight to
  // GitHub/crates.io - see SystemCardModal.tsx.
  const [systemModal, setSystemModal]         = useState<string | null>(null)
  const systemModalExit = useModalExit(systemModal)
  const [agbChecked, setAgbChecked]           = useState(false)
  const [b2bChecked, setB2bChecked]           = useState(false)
  const { theme, cycle } = useTheme()
  // Dismissal persists. Previously the banner reopened on every single page load,
  // so a returning visitor (and every click from a paid ad) got the panel back over
  // the pricing CTA. Reverted the localStorage-dismissal persistence added earlier
  // today (2026-08-05): this banner is the joke one - "we don't use cookies, so
  // there's nothing to consent to" - not a real consent mechanism, and it always
  // reappearing on refresh is the actual, deliberate, pre-existing behavior.
  const [cookieBannerOpen, setCookieBannerOpen] = useState(true)
  const [bannerClosing, setBannerClosing] = useState(false)
  const bannerRef = useRef<HTMLDivElement>(null)

  // Layout effect so the attribute lands inside the view-transition update (lib/viewTransition.ts).
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // Cookie banner never covers the footer: while the footer is in view the plate fades out,
  // and it fades back in when the reader scrolls up again. Simeon 22.11.2026: the old
  // version closed the banner for good once the footer appeared, so it looked like it
  // vanished. Only the close button dismisses it now. IntersectionObserver on the footer,
  // so it works whichever element scrolls.
  const [footerInView, setFooterInView] = useState(false)
  useEffect(() => {
    if (!cookieBannerOpen) return
    const footer = document.querySelector('footer')
    if (!footer) return
    // Simeon 23.11.2026: opening an FAQ on a short page pushed the footer out of view and the banner
    // popped in without any scrolling. Hiding stays immediate; showing again needs a real scroll
    // within the last second, so a layout shift alone (accordion, lazy content) never brings it back.
    let lastScroll = 0
    const onScroll = () => { lastScroll = performance.now() }
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) setFooterInView(true)
        else if (performance.now() - lastScroll < 1000) setFooterInView(false)
      }
    }, { rootMargin: '120px' })
    io.observe(footer)
    return () => { io.disconnect(); document.removeEventListener('scroll', onScroll, { capture: true }) }
  }, [cookieBannerOpen])

  // Lock background scroll while a modal is open - without this the page behind a
  // fixed-position modal keeps scrolling under it, which reads as "scrolling is broken."
  useEffect(() => {
    if (!checkoutModal && !reportModal && !intelModal && !libDoc) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prevOverflow }
  }, [checkoutModal, reportModal, intelModal, libDoc])

  // A tiny, neutral confirmation pop for the confetti action. Synthesized locally so
  // the interaction needs no audio asset or request; deliberately brief and quiet.
  const playPopSound = () => {
    try {
      const ctx = new AudioContext()
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      const now = ctx.currentTime
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(420, now)
      oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.07)
      gain.gain.setValueAtTime(0.018, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.start(now)
      oscillator.stop(now + 0.07)
      oscillator.addEventListener('ended', () => { void ctx.close() }, { once: true })
    } catch { /* never block the banner over audio */ }
  }

  // Upgraded from flat 6-13px circles/squares dropping in ~1s (live feedback 2026-08-14:
  // "billige confetti... machma richtig geile"): bigger mixed shapes including actual
  // ribbon-strip rectangles (not just dots), a shine highlight via inset box-shadow so
  // each piece doesn't read as a flat color chip, a wider/richer palette, and a slower
  // 3-phase fall (burst -> a mid-air sway checkpoint -> settle) instead of one straight
  // transition, so pieces flutter down instead of dropping on rails.
  // Upgraded again 2026-08-24 (live feedback: "more high grade confetti too and
  // slower fall"): richer palette (added two metallic-leaning tones), a fourth
  // diamond-cut shape variant alongside ribbon/circle/square, a slightly larger size
  // range, and both fall phases (sway + settle) slowed by roughly 45% so pieces read
  // as fluttering down rather than being pulled through the air. The removal timeout
  // below is extended to match, otherwise slower pieces get yanked away mid-fall.
  const fireConfettiFromRect = (rect: DOMRect, count: number) => {
    const colors = ['#00f5c4', '#ef4444', '#f97316', '#eab308', '#e8e8f0', '#ec4899', '#facc15', '#c9a227', '#b8c4d0']
    playPopSound()
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div')
      const shapeRoll = Math.random()
      const isRibbon = shapeRoll < 0.28
      const isCircle = !isRibbon && shapeRoll < 0.56
      const isDiamond = !isRibbon && !isCircle && shapeRoll < 0.74
      const size = 4 + Math.random() * 4  // smaller snippets, 2026-11-01
      const w = isRibbon ? size * 0.42 : size
      const h = isRibbon ? size * 1.9 : size
      const color = colors[i % colors.length]
      const startX = rect.left + Math.random() * rect.width
      const startY = rect.top + Math.random() * rect.height
      // diamond pieces are just squares with a baked-in 45deg starting rotation - the
      // offset propagates through burstSpin -> swaySpin -> fallSpin below since each
      // later spin is the previous one plus more random rotation, so a single offset
      // at the source is enough to read as a diamond silhouette without special-casing
      // every phase's transform.
      const diamondOffset = isDiamond ? 45 : 0
      el.style.cssText = `position:fixed;left:${startX}px;top:${startY}px;width:${w}px;height:${h}px;background:${color};box-shadow:inset -1px -1px 1px rgba(0,0,0,0.22),inset 1px 1px 1px rgba(255,255,255,0.35);opacity:1;border-radius:${isCircle ? '50%' : '2px'};pointer-events:none;z-index:99999;transform:translate(0,0) scale(0.4) rotate(0deg);transition:transform 0.16s cubic-bezier(.2,.9,.35,1);`
      document.body.appendChild(el)
      // force a synchronous layout so the browser commits the starting transform
      // before we change it - otherwise the transition can silently no-op.
      void el.offsetHeight
      // phase 1 - piñata burst: fast, radial, outward.
      const angle = Math.random() * Math.PI * 2
      const burstDist = 50 + Math.random() * 120
      const burstX = Math.cos(angle) * burstDist
      const burstY = Math.sin(angle) * burstDist - 34 // slight upward pop before gravity takes over
      const burstSpin = (Math.random() - 0.5) * 560 + diamondOffset
      el.style.transform = `translate(${burstX}px, ${burstY}px) scale(1.15) rotate(${burstSpin}deg)`
      setTimeout(() => {
        // phase 2 - one continuous gravity fall straight after the pop (live feedback
        // 2026-11-01: the old mid-air sway checkpoint read as pieces parking near the
        // bottom edge before dropping). ease-in curve = accelerating, like a real drop.
        const totalFall = window.innerHeight - startY + 60 + Math.random() * 80
        const fallX = burstX + (Math.random() - 0.5) * 140
        const fallSpin = burstSpin + (Math.random() - 0.5) * 900
        const fallDur = 1.1 + Math.random() * 0.7
        el.style.transition = `transform ${fallDur}s cubic-bezier(.45,.05,.85,.55), opacity 0.4s ease-in ${fallDur - 0.4}s`
        el.style.transform = `translate(${fallX}px, ${totalFall}px) scale(0.9) rotate(${fallSpin}deg)`
        el.style.opacity = '0'
      }, 160)
      setTimeout(() => el.remove(), 2400)
    }
  }

  const dismissCookieBanner = () => {
    const el = bannerRef.current
    if (el) fireConfettiFromRect(el.getBoundingClientRect(), 50)
    beacon('cookie_banner_close')
    setBannerClosing(true)
    setTimeout(() => { setCookieBannerOpen(false); setBannerClosing(false) }, 240)
  }

  const cancelCheckout = (key: string) => {
    // Funnel step 2a: user dismissed the confirmation modal without continuing.
    beacon('offer_cancel:' + key)
    setCheckoutModal(null)
  }

  // Pricing tiers route straight to the contact form now (Simeon, 2026-08-21: "ohne
  // zwischenschritt direkt zum kontaktformular") - the confirmation modal that used to
  // sit in between is gone. Pre-fills the topic field with the tier name so the visitor
  // doesn't have to type it, and beams the same funnel event a Stripe-bound click gets.
  const selectTier = (tier: string) => {
    beacon('proposal_request:' + tier)
    setTipForm(p => ({ ...p, topic: tier }))
    // Managed SOC (Simeon 18.11.): the enquiry opens as a pop-up on the spot; every other topic still leads to the contact form.
    if (tier === 'Managed SOC') {
      setTipFormState(st => (st === 'sending' ? st : 'idle'))
      setSocModalOpen(true)
      return
    }
    navigateTo('#submit')
  }

  const handleCheckout = async (tier: string) => {
    // Funnel step 2b: user hit CONTINUE TO STRIPE — beam the attempt BEFORE the
    // redirect so a Stripe-bound click counts even if the tab navigates away.
    // 2026-10-31 (Simeon: "kann nich einfach 1 sein"): tier buttons go straight to Stripe.
    // The one checkbox for ToS + B2B status lives on Stripe's page (consent_collection +
    // custom_text in stripe.rs), so the consent is recorded on the session itself.
    beacon('offer_attempt:' + tier)
    setCheckoutModal(null)
    setCheckoutLoading(tier)
    setCheckoutFail(null)
    const apiBase = (import.meta.env.VITE_API_BASE as string) ?? ''
    try {
      const res = await fetch(`${apiBase}/api/stripe/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier, locale, gclid: adClickId(), demo: demoCodeFromUrl() }),
      })
      if (!res.ok) throw new Error(`checkout ${res.status}`)
      const { url } = await res.json()
      if (!url) throw new Error('checkout response missing url')
      window.location.href = url
    } catch {
      beacon('offer_error:' + tier)
      setCheckoutFail(tier)
    } finally {
      setCheckoutLoading(null)
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('login') !== 'open') return
    params.delete('login')
    const rest = params.toString()
    window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash)
  }, [])

  // Deep link from the Trust Center landing page (trust.rfi-irfos.com, 2026-11-18): /?checkout=starter starts the same Starter purchase as
  // "Get access" in the portal sign-in window. Only that one value is honoured. The parameter is removed first, so a reload or the back
  // button cannot start the purchase a second time; a failed checkout shows the usual FailToast.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('checkout') !== 'starter') return
    params.delete('checkout')
    const rest = params.toString()
    window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash)
    // The demo's Get access links here too (Simeon 2026-11-28) and carries ?demo=, so the two sources stay apart in the funnel.
    beacon(params.get('demo') ? 'demo_checkout' : 'trust_center_checkout')
    // Deferred out of the effect body (it sets state) and deliberately without a cleanup: the parameter is already gone, so a remount
    // cannot start a second purchase, while clearing the timer would swallow the only one.
    window.setTimeout(() => { void handleCheckout('review_starter') }, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Some tiers use a pre-made Stripe Payment Link (buy.stripe.com) instead of a
  // backend-generated checkout session - same B2B/ToS-gated modal either way, this
  // just decides where "Continue to Stripe" actually sends the browser.
  const confirmCheckout = () => {
    if (!checkoutModal) return
    if (checkoutModal.directUrl) {
      beacon('offer_attempt:' + checkoutModal.key)
      const url = checkoutModal.directUrl
      setCheckoutModal(null)
      window.location.href = url
      return
    }
    handleCheckout(checkoutModal.key)
  }

  const mobile = useMobile()
  // Services footer column (2026-10-31, buyer-term sweep): real crawlable links to the four
  // search landing pages from every public view. German visitors get the /de/ twins so the
  // German footer feeds link equity to German pages (the /de/ homepage was "crawled, not
  // indexed" in Search Console). Used by both the mobile and the desktop footer list below.
  const servicesPrefix = locale === 'de' ? '/de' : ''
  // One Services heading, links in two columns (Simeon 22.11.2026): left one-off tests and audits, right what runs
  // continuously (operations, compliance, Graz). New landing pages join the column they belong to.
  const servicesGroup = {
    heading: t.footer.groups.services.heading, span: 6, cols: 2, links: [
      { label: t.footer.groups.services.links.pentest, href: `${servicesPrefix}/penetration-testing/` },
      { label: t.footer.groups.services.links.apiSecurity, href: `${servicesPrefix}/api-security-testing/` },
      { label: t.footer.groups.services.links.appSecurityAudit, href: `${servicesPrefix}/app-security-audit/` },
      { label: t.footer.groups.services.links.codeReview, href: `${servicesPrefix}/secure-code-review/` },
      { label: t.footer.groups.services.links.cloud, href: `${servicesPrefix}/cloud-security-assessment/` },
      { label: t.footer.groups.services.links.domainCheck, href: `${servicesPrefix}/domain-security-test/` },
      { label: t.footer.groups.services.links.trackerSdk, href: `${servicesPrefix}/app-tracker-sdk-check/` },
      { label: t.footer.groups.services.links.gdprAppAudit, href: `${servicesPrefix}/gdpr-app-audit/` },
      { label: t.footer.groups.services.links.aiApp, href: `${servicesPrefix}/ai-app-privacy-audit/` },
      { label: t.footer.groups.services.links.aiLlm, href: `${servicesPrefix}/ai-llm-security-testing/` },
      { label: t.footer.groups.services.links.architecture, href: `${servicesPrefix}/security-architecture-review/` },
      // second column: what runs continuously (operations, compliance, Graz)
      // Trust Center lives on its own host (trust.rfi-irfos.com), so this link is absolute.
      { label: t.footer.groups.services.links.trustCenter, href: 'https://trust.rfi-irfos.com/' },
      { label: t.footer.groups.services.links.itSecurityGraz, href: `${servicesPrefix}/it-security-graz/` },
      { label: t.footer.groups.services.links.managedSoc, href: `${servicesPrefix}/managed-soc/` },
      { label: t.footer.groups.services.links.remediation, href: `${servicesPrefix}/vulnerability-remediation/` },
      { label: t.footer.groups.services.links.compliance, href: `${servicesPrefix}/compliance-automation/` },
      { label: t.footer.groups.services.links.nis2Consulting, href: `${servicesPrefix}/nis2-consulting/` },
      { label: t.footer.groups.services.links.nis2, href: `${servicesPrefix}/nis2-software-vendors/` },
      { label: t.footer.groups.services.links.threatIntel, href: `${servicesPrefix}/threat-intelligence/` },
      { label: t.footer.groups.services.links.vendorRisk, href: `${servicesPrefix}/vendor-risk-management/` },
      { label: t.footer.groups.services.links.vantaRemediation, href: `${servicesPrefix}/vanta-remediation/` },
      { label: t.footer.groups.services.links.dataSolutions, href: '/data-solutions/' },
    ],
  }

  useEffect(() => {
    // `evidenceMods` must be a dependency since the 2026-10-24 evidence chunk
    // split: on the first switch to the evidence view the TrackRecord section
    // is not mounted yet (the chunk is still loading), so ledgerRef.current is
    // null, this effect bailed - and with [view] alone it never re-ran. Result
    // (live bug, 2026-10-26): ledgerFired stayed false forever and all 387
    // ledger rows sat at opacity 0 under a fully rendered header. Re-running
    // when the chunk lands arms the observer + fallback against the real node.
    const el = ledgerRef.current; if (!el) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setLedgerFired(true); obs.disconnect() }
    }, { threshold: 0 })
    obs.observe(el)
    // bulletproof fallback: on a very tall rows container the ratio can never
    // cross a nonzero threshold, so guarantee rows render even if the observer never fires.
    const fallback = setTimeout(() => setLedgerFired(true), 800)
    return () => { obs.disconnect(); clearTimeout(fallback) }
  }, [view, evidenceMods])

  useEffect(() => {
    // revealSuppressed itself still had the exact race ScrambleHeading's comment
    // above already diagnosed and worked around with 'rfi-nav-jump': a fixed 800ms
    // window guessing at an unrelated smooth-scroll's actual duration. ScrambleHeading
    // routed around it entirely; Reveal's `settled` (shared.tsx) still reads
    // revealSuppressed.current LIVE on every scroll frame, so the same race still
    // applied there - live feedback ("greys out" / "auto-zooms" after a nav click)
    // traced to this: on a long jump the flag flips back to false while the native
    // scroll is still mid-flight, `settled` recomputes from the real (not-yet-arrived)
    // scrollYProgress for a frame, and the element visibly drops before snapping back
    // in once the scroll actually stops. Fixed the same way as the timing problem
    // itself should be fixed: release on the browser's own `scrollend` signal instead
    // of a guessed delay, with the old 1600ms bumped-up timeout only as a safety net
    // for browsers without `scrollend` or a same-position click that never scrolls.
    // `scrollend` fires the instant the browser considers the scroll physically over,
    // but Framer's own scroll-position pipeline (useScroll's passive listener) can still
    // be a frame or two behind processing that final position. Flipping revealSuppressed
    // off synchronously in scrollend's own handler raced that catch-up: the next
    // `scrollYProgress` recompute could land BEFORE Framer had the true resting offset,
    // producing a real (not suppressed) `settled` value slightly under 1 - visible as a
    // small last-instant leftward/rightward correction right as the scroll stops (live
    // feedback: "starts loading good, but then in last second nudges to the left").
    // Fix: hold suppression through two animation frames after scrollend before releasing,
    // so Framer's pipeline has caught up to the real final position while still suppressed -
    // by the time release actually flips the flag, nothing left in flight recomputes it.
    let releaseTimer: ReturnType<typeof setTimeout>
    const release = () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        revealSuppressed.current = false
      }))
      window.removeEventListener('scrollend', release)
      clearTimeout(releaseTimer)
    }
    const suppressUntilSettled = () => {
      revealSuppressed.current = true
      window.removeEventListener('scrollend', release)
      window.addEventListener('scrollend', release, { once: true })
      clearTimeout(releaseTimer)
      releaseTimer = setTimeout(release, 1600)
    }
    const handler = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      if (!a) return
      const href = a.getAttribute('href')!
      if (href.length < 2) {
        // bare "#" (e.g. the logo) - scroll to top, still suppress Reveal so hero/KPIs
        // don't get stuck mid-transform from the jump (same fix as named-anchor links below)
        e.preventDefault()
        suppressUntilSettled()
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      const target = document.querySelector(href)
      if (!target) return
      e.preventDefault()
      suppressUntilSettled()
      // Land the section top BELOW the fixed 64px nav, not at/past it. This used to
      // aim for "+10" (justified by a comment claiming section content sits ~100px
      // into the section, so the actual heading would clear the nav) - that assumption
      // went stale when section top padding was tightened to 48px, so the heading
      // itself was landing at roughly y=48-60, i.e. still partly UNDER the fixed nav's
      // blurred background. Two visible symptoms of the same root cause: (a) the nav's
      // backdrop-filter blur washing the heading out, and (b) Reveal's scroll-scrubbed
      // `settled` value (shared.tsx) computing well below 1 for a short element sitting
      // that close to the very top of the transit it tracks - both read as "greys out"
      // right after a nav click. Scrolling to clear the nav with real margin fixes both.
      const NAV_HEIGHT = 74 // floating pill nav: 14px top inset + 60px bar height
      const abs = target.getBoundingClientRect().top + window.pageYOffset
      window.scrollTo({ top: Math.max(0, abs - NAV_HEIGHT - 20), behavior: 'smooth' })
      // Explicit signal for ScrambleHeading (2026-08-05): fires deterministically at
      // the moment of the click itself, independent of scroll/threshold timing.
      target.dispatchEvent(new CustomEvent('rfi-nav-jump', { bubbles: true }))
    }
    document.addEventListener('click', handler)
    // Same "greys out" race, different trigger: a direct load/refresh/bookmark on a
    // hash URL (e.g. rfi-irfos.com/#evidence) jumps the scroll position natively,
    // with no click for `handler` above to catch - so Reveal's `settled` was computing
    // off the browser's own mid-flight scroll correction with no suppression at all.
    // Same fix, same release path (scrollend or the 1600ms fallback).
    if (window.location.hash.length > 1) suppressUntilSettled()
    return () => { document.removeEventListener('click', handler); window.removeEventListener('scrollend', release); clearTimeout(releaseTimer) }
  }, [])

  // A welcome for whoever opened devtools (Simeon 18.11.: invitation instead of disclosure tone). Runs once, and
  // every claim in it is one we can actually back up (see the section-tracking effect
  // below - in-memory only, no cookie, no localStorage, nothing survives a reload).
  useEffect(() => {
    const big = 'font-family:monospace;font-size:32px;font-weight:900;color:#00f5c4'
    const h = 'font-size:15px;font-weight:700;color:#e8e8f0'
    const p = 'font-size:12px;color:#a0a0b8;line-height:1.7'
    const mono = 'font-family:monospace;font-size:11px;color:#7a7aa0'
    const link = 'font-size:12px;color:#00f5c4;font-weight:700'
    const crit = 'font-family:monospace;font-size:11px;font-weight:900;color:#ef4444'
    const high = 'font-family:monospace;font-size:11px;font-weight:900;color:#f97316'
    const med = 'font-family:monospace;font-size:11px;font-weight:900;color:#eab308'
    const low = 'font-family:monospace;font-size:11px;font-weight:900;color:#6b7280'

    console.log('%crfi-irfos', big)
    console.log('%cwelcome. we expected you.', h)
    console.log('%cthis tab has a regular audience: engineers, researchers, and the occasional person who just wanted to see what happens. all of them are welcome here, and all of them are the reason this message exists.', p)
    console.log('%cwe read other people\'s source for a living, so reading ours is only fair. take your time, nothing moves while you look.', p)
    console.log('%cso here\'s the audit, root level, on ourselves:', h)
    console.log('%cC0%c - hardcoded secrets: none.\n%cH0%c - third-party analytics: none.\n%cH0%c - cookies for anything beyond a theme toggle: none.\n%cM0%c - fingerprinting: none.\n%cL0%c - third-party fonts, CDNs, or other silent third-party requests: none.',
      crit, mono, high, mono, high, mono, med, mono, low, mono)
    console.log('%cone thing we do count, on our own server: page loads, a few named clicks like request access, and yes, opening devtools. each of those is a number with no name attached, set without a cookie and without anything stored in your browser. you just made one go up by one, and we are glad you did.', p)
    console.log('%cpeople who end up here tend to think the way our team does: curious, careful, and a little suspicious of anything that says trust me. that is why we publish a trust center and keep promises out of it.', p)
    console.log('%cif that sounds like you, say hello.', h)
    console.log('%ccareer@rfi-irfos.com: if opening devtools is a reflex for you, write to us', link)
    console.log('%ccontact@rfi-irfos.com: or just say hi', link)
    console.log('%ctrust.rfi-irfos.com: how a company shows its security without a questionnaire', link)
    console.log('%cgithub.com/rfi-irfos: the code, if you want the receipts', link)
    console.log('%ca regulated austrian not-for-profit. everything built in-house. human-powered, agent-native.', mono)
  }, [])

  // Who actually opens devtools, not just who we joke to about it. Window-size heuristic -
  // a docked devtools panel shrinks the inner viewport relative to the outer window past a
  // clear threshold. Passive, no timing tricks, no debugger statements. Same one-shot,
  // in-memory-only pattern as the section-view tracker below: fires at most once per
  // pageview, nothing persisted, gone on refresh. Misses undocked/separate-window devtools,
  // which is fine - this is curiosity, not a security control.
  useEffect(() => {
    let fired = false
    const threshold = 160
    const check = () => {
      if (fired) return
      const widthGap = window.outerWidth - window.innerWidth
      const heightGap = window.outerHeight - window.innerHeight
      if (widthGap > threshold || heightGap > threshold) {
        fired = true
        fetch(LIGHTHOUSE_BEACON, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: location.pathname, section: 'devtools-opened', site: 'rfi-irfos' }),
        }).catch(() => {})
      }
    }
    const id = window.setInterval(check, 1000)
    check()
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    // beacon on page load
    const q = new URLSearchParams(location.search)
    fetch(LIGHTHOUSE_BEACON, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true, // a quick bounce would otherwise abort the page-view itself
      body: JSON.stringify({
        path: location.pathname,
        referrer: document.referrer,
        utm_source: q.get('utm_source') ?? '',
        utm_medium: q.get('utm_medium') ?? '',
        utm_campaign: q.get('utm_campaign') ?? '',
        // Google Ads' own auto-tagging appends gclid with no UTM params at all - without
        // reading it, a click from an ad with no manual UTM setup was indistinguishable
        // from direct/organic traffic on the backend. See lighthouse's track.rs.
        gclid: q.get('gclid') ?? '',
        site: 'rfi-irfos',
      }),
    }).catch(() => {})
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // In-app view switches (home -> /access/ etc.) are real page views too (Lighthouse round 66):
  // the page-load beacon above fires once per load, so a click on "Access" never counted as a
  // visit to /access/. Same body shape, no visitor id; skipped on the first render.
  const viewTracked = useRef(false)
  useEffect(() => {
    if (!viewTracked.current) { viewTracked.current = true; return }
    fetch(LIGHTHOUSE_BEACON, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ path: location.pathname, referrer: document.referrer, site: 'rfi-irfos', ...attributionParams() }),
    }).catch(() => {})
  }, [view])

  // Section-level view counts - plain hit-counter per section, nothing more. The `seen` set
  // lives only in this component's memory: never written to a cookie, localStorage, or
  // sessionStorage, so it's gone the moment the page reloads. No visitor id is sent - this
  // can only ever answer "how many page-loads scrolled past section X today", never "who".
  useEffect(() => {
    const seen = new Set<string>()
    const sectionIds = ['research', 'systems', 'projects', 'evidence', 'track-record', 'timeline', 'submit', 'access', 'pricing', 'team', 'coop-partners', 'contact']
    const els = sectionIds.map(id => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    if (!els.length) return
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const id = entry.target.id
        if (seen.has(id)) continue
        seen.add(id)
        // Plain fetch, not sendBeacon - sendBeacon defaults to text/plain and the backend's
        // Json extractor expects application/json; this matches the proven page-load beacon above.
        fetch(LIGHTHOUSE_BEACON, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: location.pathname, section: id, site: 'rfi-irfos' }),
        }).catch(() => {})
      }
    }, { threshold: 0.4 })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [view])

  async function submitTip(e: React.FormEvent) {
    e.preventDefault()
    if (tipForm.topic === 'Security Disclosure' && !tipForm.lawful) return
    if (tipForm.botcheck) { setTipFormState('ok'); return }
    setTipFormState('sending')
    // Posts same-origin to our own backend, which relays into the Lighthouse CRM with the key held
    // server side and mails us through Brevo. If that fails, the error state carries a mailto.
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tipForm.handle || 'anonymous',
          email: tipForm.email,
          phone: tipForm.target,
          // The client-side botcheck gate above (line ~497) only stops a browser
          // running this exact JS - anything posting straight to /api/contact skips it
          // entirely. Sending the honeypot value through lets the backend enforce it too.
          botcheck: tipForm.botcheck,
          gclid: adClickId(),
          message: [
            tipForm.topic ? `Topic: ${tipForm.topic}` : null,
            tipForm.target ? `Target: ${tipForm.target}` : null,
            `Credit preference: ${tipForm.credit}`,
            '',
            tipForm.finding,
          ].filter(v => v !== null).join('\n'),
        }),
      })
      if (!res.ok) throw new Error(String(res.status))
      beacon('lead_submitted')
      setTipFormState('ok')
      setTipForm({ topic: '', handle: '', email: '', target: '', credit: 'anonymous', finding: '', lawful: false, botcheck: '' })
    } catch {
      // Never report success on a failed send: the error state carries a pre-filled mailto so the
      // visitor can still reach us.
      setTipFormState('err')
    }
  }

  return (
    <div style={{
      backgroundColor: theme === 'dark' ? '#000000' : theme === 'hc' ? '#000000' : 'var(--bg)',
      // position:relative + zIndex:0 give this wrapper its own stacking context -
      // without it, ScrollSpine's zIndex:-1 rail escapes to the document root's
      // stacking context and paints BEHIND this div's own background instead of
      // in front of it, i.e. invisible. Everything else in the page (nav, modals,
      // dropdowns) already carries its own explicit positive z-index and is
      // unaffected by this - they paint above the spine exactly as before.
      // overflowX: 'clip', not 'hidden' (fixed 2026-09-13) - per spec, setting
      // overflow-x to anything but visible while overflow-y is left at its
      // default forces overflow-y to compute as 'auto' too, which makes this
      // div a scroll container for `position: sticky` purposes even though it
      // never actually scrolls (its own scrollHeight always equals its
      // clientHeight - the real page scroll happens on the document). Every
      // sticky element anywhere on the site was silently computing its stuck
      // position against this div's inert scrollport instead of the viewport,
      // so it just moved with the page like a normal static element (found via
      // Pricing.tsx's card-stack effect never sticking). `overflow: clip`
      // clips the same way `hidden` does but isn't a scrolling mechanism, so
      // it doesn't trigger the overflow-y auto-computation at all.
      position: 'relative', zIndex: 0,
      color: 'var(--text)', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", minHeight: '100vh', overflowX: 'clip' }}>

      {/* Photo backdrop, on its own layer (live feedback 2026-08-14: "it takes too
          much attention, like a drummer overshadowing the band, not carrying it" -
          wants it to recede, not compete with content). filter: blur() was tried
          in the same pass and reverted immediately after ("remove the blur...the
          blur looks bad") - grain + the raised tint opacity below are what's
          actually doing the "recede" work now. Kept as its own layer (split out
          from the wrapper's own background) regardless, since a dedicated paint
          layer is harmless and keeps this ready if blur or another per-layer
          effect comes back. position:absolute + inset:0 inside this
          position:relative wrapper spans the exact same box the background used
          to cover directly - same sizing/crop behavior as before, just its own
          paint layer. Tint opacity raised a touch (0.42->0.5 dark, 0.38->0.46
          light) to push the photo further back as ambient texture. hc untouched,
          its 0.8 overlay is the accessibility-mandated one. */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, zIndex: -2, pointerEvents: 'none',
        // Own compositor layer: this page-tall photo + gradient stack is otherwise
        // re-rasterised as tiles scroll into view (measured +9 fps with this alone).
        willChange: 'transform',
        backgroundBlendMode: 'normal',
        // Live feedback 2026-08-14: "die bottom bar braucht ein bissl weniger
        // opacity gegen den BG dass man die pages da unten sieht" - footer has
        // no background of its own, so this page-wide tint is what was dimming
        // it too. Nudged back down a step (was raised for the grain/blur pass
        // earlier this session, see the comment above this block).
        // Follow-up feedback: AppPrivacySection carries its own flat
        // rgba(0,245,196,0.03) background, and the extra hair of contrast that
        // adds against the photo backdrop was liked enough to want it EVERY
        // section has, not just that one - added here instead, as the topmost
        // layer of this page-wide gradient stack, so it's uniform top to bottom
        // rather than one section abruptly reading slightly darker than its
        // neighbors. AppPrivacySection's own copy removed below to avoid
        // doubling it up right there.
        // Live feedback 2026-08-14: "mehr schwarztönung... der BG passt wies isch
        // aber die schwarzung muss dunker sein, sodass alles was der kunde sieht
        // sich noch besser abhebt" - flat black raised 0.4->0.6, applied top to
        // bottom via this same page-wide layer, no other change to the photo
        // itself (position/crop/asset all untouched).
        // Live feedback 2026-08-14 (third bump in a row): "der tint NOCH ein
        // bissche besser" - 0.75 -> 0.85.
        // 2026-10-24: teal wash removed, plain black tint (live feedback: teal read too
        // cyberpunk; black vs navy compared side by side on localhost, black won).
        background: theme === 'dark'
          ? 'linear-gradient(rgba(0,0,0,0.88), rgba(0,0,0,0.88)), url("/page-structure-dark.webp") center top / cover no-repeat'
          : theme === 'light'
            ? 'linear-gradient(rgba(0,245,196,0.03), rgba(0,245,196,0.03)), linear-gradient(rgba(250,245,239,0.36), rgba(250,245,239,0.36)), url("/page-structure-light.jpeg") center top / cover no-repeat'
            : 'linear-gradient(rgba(0,0,0,0.8), rgba(0,0,0,0.8)), url("/page-structure-dark.webp") center top / cover no-repeat',
      }} />

      {/* Grain overlay (live feedback 2026-08-14: the photo backdrop looked too
          clean/digital, "more like a newspaper print"; opacity raised 0.05->0.08
          in the same pass that added the blur above, "more grainy"). SVG
          feTurbulence noise, not a shipped PNG - generates the texture at render
          time so there's no extra asset request. mix-blend-mode: 'overlay' is the
          whole effect: breaks up the photo's otherwise perfectly smooth gradients
          just enough to read as printed rather than rendered. position:fixed is
          fine here (unlike the photo layer above) since a repeating noise tile has
          no crop/zoom concerns tied to viewport size the way a single photo does. */}
      <div aria-hidden="true" style={{
        position: 'fixed', inset: 0, zIndex: -1, pointerEvents: 'none',
        // No mix-blend-mode here on purpose: a fixed full-viewport overlay blend forces the
        // compositor to re-blend the whole viewport on every scroll frame (measured: halved
        // scroll FPS). Grain is desaturated in the SVG itself and shown with a normal blend.
        opacity: 0.07,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'repeat', backgroundSize: '180px 180px',
      }} />

      <ScrollSpine theme={theme} />

      <ResearchDocModal slug={libDoc} onClose={closeDoc} h1={!!initialDocSlug} />

      {/* REPORT PDF MODAL */}
      {reportModalExit.rendered && (
        // Blurred backdrop to match the checkout/proposal modals (live feedback
        // 2026-08-14: that's "the canonical template", this one was still the older
        // flat rgba(0,0,0,0.85) dim with no blur - now the same blur(14px) treatment).
        <div className={`rfi-modal-backdrop${reportModalExit.closing ? ' rfi-modal-backdrop-out' : ''}`} onClick={() => setReportModal(null)} style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(4,4,7,0.7)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          {/* Same always-dark carbon chrome as the checkout/intel modals (live
              feedback 2026-08-14) - fixed light hex text, not var(--text*)/var(--accent-text),
              which resolve dark in light mode and went illegible against this panel. */}
          <div className={`rfi-modal-panel${reportModalExit.closing ? ' rfi-modal-panel-out' : ''}`} onClick={e => e.stopPropagation()} style={{
            // Same big reading window as the research library (Simeon 22.11.2026); vh / 0.9 undoes html zoom 0.9.
            width: '100%', maxWidth: 1280, height: 'calc(96vh / 0.9 - 2rem)', overflow: 'hidden', display: 'flex', flexDirection: 'column',
            background: 'linear-gradient(155deg, #17171d 0%, #0a0a0c 28%, #050506 52%, #131319 76%, #08080a 100%), repeating-linear-gradient(112deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 3px)',
            backgroundBlendMode: 'overlay',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), inset 0 0 50px rgba(0,0,0,0.55), 0 20px 60px rgba(0,0,0,0.65)',
            border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14,
          }}>
            {/* Eindeutige Seiten-h1 der Report-Route (SEO-Gate: genau eine h1 je Seite, je Report
                verschieden). Visuell versteckt, damit das Modal sichtbar unveraendert bleibt. */}
            {evidenceMods && (() => {
              const openSlug = evidenceMods.tr.reportSlug(reportModalExit.rendered)
              const f = openSlug === initialReportSlug ? evidenceMods.tr.getReportFacts(openSlug) : null
              return f ? <h1 style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>{evidenceMods.tr.reportH1(f, locale)}</h1> : null
            })()}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <span style={{ fontSize: 'var(--fs-label)', color: TEAL }}>{t.reportModal.label}</span>
              {/* Teilen-Button links neben dem Schliessen-Button; teilt immer /evidence/<slug>/ (2026-10-31). */}
              {evidenceMods && <evidenceMods.tr.ReportShare slug={evidenceMods.tr.reportSlug(reportModalExit.rendered)} locale={locale} />}
              <button onClick={() => setReportModal(null)} aria-label={locale === 'de' ? 'Schließen' : 'Close'} style={{ background: 'none', border: 'none', color: '#8a8aa0', cursor: 'pointer', fontSize: 'var(--fs-lead)', lineHeight: 'var(--lh-tight)', padding: '9px 11px' }}>&#x2715;</button>
            </div>
            {/* FIXED (live bug report, mobile Chrome screenshots, 2026-08-16): a bare
                <iframe src="*.pdf"> rendered the report fine on desktop (Chrome ships
                a PDF viewer that also works embedded in an iframe there) but came
                back as a blank grey box with a broken-file icon on mobile Chrome -
                confirmed by reproduction: the network request for the PDF returns
                200, then the iframe's navigation to it gets aborted client-side,
                which is the standard signature of a browser that can't hand the
                response off to an inline PDF renderer. Mobile browsers in general
                don't reliably support inline PDF embeds the way desktop does, so
                rather than keep shipping a broken embed on every phone, mobile skips
                the iframe entirely and shows an explicit "open it yourself" CTA - the
                PDF itself opens fine as a normal top-level navigation/download on
                mobile, this only routes around the broken INLINE case. Desktop is
                unchanged (the iframe already works there). */}
            {mobile ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: '32px 24px', textAlign: 'center' }}>
                <svg width="40" height="48" viewBox="0 0 20 24" fill="none" style={{ opacity: 0.6 }}>
                  <path d="M2 1h11l5 5v16a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" stroke="#8a8aa0" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M13 1v5h5" stroke="#8a8aa0" strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
                <p style={{ color: '#a0a0b8', fontSize: 'var(--fs-small)', lineHeight: 'var(--lh-body)', margin: 0, maxWidth: 320 }}>{t.reportModal.mobileFallbackHint}</p>
                <a
                  href={reportModalExit.rendered}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => beacon('report_modal_mobile_open')}
                  className="fx-cta-glass"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none',
                    fontWeight: 700, fontSize: 'var(--fs-small)',
                    padding: '11px 20px', borderRadius: 8, letterSpacing: '0.02em',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><path d="M15 3h6v6" /><path d="M10 14L21 3" /></svg>
                  {t.reportModal.mobileOpenLabel}
                </a>
              </div>
            ) : (
              <iframe src={reportModalExit.rendered + '#view=FitH'} style={{ flex: 1, border: 'none', width: '100%' }} title={t.reportModal.iframeTitle} />
            )}
          </div>
        </div>
      )}

      {/* INTEL ARTICLE MODAL - clicking a ledger row's Intel cell opens this. Written
          as one flowing piece, no sub-headers inside the prose itself (Simeon, 2026-08-08:
          "nicht mit den headers, aber halt einfach total sauberer artikel") - only the
          technical finding at the bottom is visually separated, kept for anyone who wants
          to verify the plain-language explanation against the actual audit evidence. */}
      {intelModalExit.rendered && (() => {
        const intelModal = intelModalExit.rendered
        const sep = ' — meaning '
        const si = intelModal.finding.indexOf(sep)
        const technical = si === -1 ? intelModal.finding : intelModal.finding.slice(0, si)
        const meaning = si === -1 ? intelModal.finding : intelModal.finding.slice(si + sep.length)
        return (
          // Blurred backdrop to match the checkout/proposal modals - same reasoning
          // as the Report PDF modal above.
          <div className={`rfi-modal-backdrop${intelModalExit.closing ? ' rfi-modal-backdrop-out' : ''}`} onClick={() => setIntelModal(null)} style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(4,4,7,0.7)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            {/* Same canonical carbon-gradient template as the checkout/proposal modals
                (live feedback 2026-08-14: this one was still on a flat hardcoded navy
                panel, "auch nichtmal in dem carbon style") - and, same as those, this
                chrome is deliberately always-dark independent of the site theme
                toggle, so every text color inside is a fixed light hex, NOT a
                var(--text*) token (those resolve to near-black in light mode and read
                as illegible dark-on-navy - the actual light-mode contrast bug). */}
            <div className={`rfi-modal-panel${intelModalExit.closing ? ' rfi-modal-panel-out' : ''}`} onClick={e => e.stopPropagation()} style={{
              width: '100%', maxWidth: 780, maxHeight: '85vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
              background: 'linear-gradient(155deg, #17171d 0%, #0a0a0c 28%, #050506 52%, #131319 76%, #08080a 100%), repeating-linear-gradient(112deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 3px)',
              backgroundBlendMode: 'overlay',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), inset 0 0 50px rgba(0,0,0,0.55), 0 20px 60px rgba(0,0,0,0.65)',
              border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: 'var(--fs-label)', color: 'var(--text2)' }}>{intelModal.target} · {intelModal.market} · {intelModal.sev}</div>
                <button onClick={() => setIntelModal(null)} style={{ background: 'none', border: 'none', color: '#8a8aa0', cursor: 'pointer', fontSize: 'var(--fs-lead)', lineHeight: 'var(--lh-tight)', padding: '9px 11px' }}>&#x2715;</button>
              </div>
              <div style={{ padding: '26px 28px', overflowY: 'auto' }}>
                {/* Newspaper-style headline - the thing a visitor with zero technical
                    background reads first and instantly understands. Falls back to
                    nothing (meaning paragraph just runs first, as before) until every
                    ledger entry has one written - Simeon, 2026-08-08. */}
                {intelModal.headline && (
                  <h3 style={{ fontSize: 'var(--fs-h3)', lineHeight: 'var(--lh-tight)', fontWeight: 700, color: '#e8e8f0', margin: '0 0 14px' }}>{intelModal.headline}</h3>
                )}
                <p style={{ fontSize: 'var(--fs-lead)', lineHeight: 'var(--lh-body)', color: '#e8e8f0', margin: 0 }}>{meaning}</p>
                <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: 'var(--fs-label)', color: 'var(--text2)', marginBottom: 7 }}>{t.intelModal.evidenceLabel}</div>
                  <p style={{ fontSize: 'var(--fs-small)', lineHeight: 'var(--lh-body)', color: 'var(--text2)', margin: 0 }}>{technical}</p>
                </div>
              </div>
            </div>
          </div>
        )
      })()}

      {/* B2B CHECKOUT CONFIRMATION MODAL - cards on the page only show tier/price/CTA now;
          this is where the full breakdown actually lives, right above the terms. */}
      {checkoutModalExit.rendered && (() => {
        const checkoutModal = checkoutModalExit.rendered
        return (
        // Backdrop now blurs the page behind it (same idea as the header's scroll blur)
        // so the modal visually pops forward instead of just dimming - added 2026-07-31
        // alongside the carbon-gradient panel below, same technique as the cookie banner
        // but pushed darker for contrast against a blurred page.
        <div className={`rfi-modal-backdrop${checkoutModalExit.closing ? ' rfi-modal-backdrop-out' : ''}`} style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(4,4,7,0.7)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', display: 'flex', alignItems: mobile ? 'flex-end' : 'center', justifyContent: 'center', padding: mobile ? 0 : '1rem' }}>
          <div className={`rfi-modal-panel${checkoutModalExit.closing ? ' rfi-modal-panel-out' : ''}`} style={{
            background: 'linear-gradient(155deg, #17171d 0%, #0a0a0c 28%, #050506 52%, #131319 76%, #08080a 100%), repeating-linear-gradient(112deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 3px)',
            backgroundBlendMode: 'overlay',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06), inset 0 0 50px rgba(0,0,0,0.55), 0 20px 60px rgba(0,0,0,0.65)',
            border: '1px solid rgba(255,255,255,0.08)', borderRadius: mobile ? '14px 14px 0 0' : 14, padding: mobile ? '18px 16px 26px' : '32px 28px', maxWidth: mobile ? '100%' : 780, width: '100%', maxHeight: mobile ? '92vh' : '88vh', overflowY: 'auto' }}>
            {/* This modal's chrome is deliberately always-dark (carbon gradient, same family as
                the cookie banner but darker), independent of the
                site theme toggle - so every text color inside it is a fixed light hex, NOT a
                var(--text*) token, which would resolve to near-black in light mode and read as
                illegible grey-on-navy. */}
            <ModalTierBody tier={checkoutModal.tier} price={checkoutModal.price} desc={checkoutModal.desc} delivery={checkoutModal.delivery} mobile={mobile} bullets={checkoutModal.bullets} bring={checkoutModal.bring} mechanism={checkoutModal.mechanism} receive={checkoutModal.receive} />
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 20 }}>
              <div style={{ fontSize: 'var(--fs-label)', color: 'var(--text2)', marginBottom: 10 }}>{t.checkoutModal.orderConfirmation}</div>
              {/* Single combined checkbox, not two - the old two-checkbox gate (business-customer
                  declaration + separate ToS/no-refund consent) meant the Continue button stayed
                  disabled through two clicks, not one, and funnel data showed most people never
                  cleared it: 68 clicks this month, cancel rates 50-100% per tier, ATTEMPT stuck
                  at 0-1, PAID at 0 everywhere. Merged 2026-07-31 - same legal content, one action. */}
              <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 24, cursor: 'pointer' }}>
                <input type="checkbox" checked={agbChecked} onChange={e => { setAgbChecked(e.target.checked); setB2bChecked(e.target.checked) }}
                  style={{ marginTop: 3, accentColor: TEAL, width: 18, height: 18, flexShrink: 0 }} />
                <span style={{ color: '#a0a0b8', fontSize: mobile ? 'var(--fs-body)' : 'var(--fs-small)', lineHeight: 'var(--lh-body)' }}>
                  {t.checkoutModal.agreementPrefix}<strong style={{ color: '#e8e8f0' }}>{t.checkoutModal.agreementBusinessCustomer}</strong>{t.checkoutModal.agreementMiddle}<a href={localeHref('/agb/', locale)} target="_blank" rel="noopener" style={{ color: 'var(--accent-text)' }}>{t.checkoutModal.agreementTos}</a>{t.checkoutModal.agreementSuffix}
                </span>
              </label>
              {/* Cancel/Pay order swapped (live feedback 2026-08-16) - primary action
                  now sits on the right, the more common placement for the "confirm"
                  button in a two-button row. */}
              <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: 10 }}>
                <button onClick={() => cancelCheckout(checkoutModal.key)}
                  style={{ flex: 1, padding: '13px', background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, color: '#8a8aa0', fontSize: 'var(--fs-small)', cursor: 'pointer' }}>
                  {t.checkoutModal.cancel}
                </button>
                <button onClick={confirmCheckout}
                  disabled={!agbChecked || !b2bChecked}
                  style={{
                    flex: mobile ? undefined : 2, padding: '13px', borderRadius: 6, fontSize: 'var(--fs-small)', fontWeight: 700,
                    // Always reads as "the real button", checked or not - a fully disabled-looking
                    // grey-on-transparent button next to a loud red Cancel was the actual conversion
                    // killer here, not the copy. Unchecked state keeps a visible teal outline instead.
                    background: agbChecked && b2bChecked ? TEAL : 'rgba(0,245,196,0.08)',
                    border: `1px solid ${agbChecked && b2bChecked ? TEAL : 'rgba(0,245,196,0.4)'}`,
                    color: agbChecked && b2bChecked ? '#070711' : 'rgba(0,245,196,0.55)',
                    cursor: agbChecked && b2bChecked ? 'pointer' : 'not-allowed',
                  }}>
                  {t.checkoutModal.payButton(checkoutModal.price)}
                </button>
              </div>
              {/* Soft off-ramp for someone who reaches checkout but isn't ready to pay
                  immediately - needs internal approval, wants to talk first - who previously
                  had no option except Cancel (a dead end, tracked as offer_cancel same as
                  genuine abandonment). Distinct beacon event so this doesn't get counted as
                  a dropout in the funnel. */}
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <a href="#submit" onClick={e => {
                  e.preventDefault()
                  beacon('offer_talk_first:' + checkoutModal.key)
                  setCheckoutModal(null)
                  navigateTo('#submit')
                }} style={{ fontSize: 'var(--fs-small)', color: '#8a8aa0', textDecoration: 'underline', cursor: 'pointer' }}>
                  {t.checkoutModal.talkFirstInstead}
                </a>
              </div>
            </div>
          </div>
        </div>
        )
      })()}

      {/* Live feedback 2026-08-14: nav wordmark/links were invisible in light
          theme on the Systems/Evidence/Access views ("in white mode the name is
          not visible... should be black writing, not grey"). Root cause: the
          light hardcoded nav colors were gated purely on `scrolled`
          (window.scrollY > 40), on the assumption that "unscrolled" always
          meant "still sitting on the dark hero" - true on the home view, but
          those other views are their own light-themed sections with no hero at
          all, and can render with scrollY still at/near 0 right after a view
          switch (no hero to scroll past). Gated on the view too now, so the
          light-text fallback only ever applies where the dark hero actually is. */}
      {/* Skip link (Lighthouse R128): keyboard users jump past the nav straight to the view.
          Focus is moved by hand because '#...' hrefs feed the view router here. */}
      <a href="#main-content" className="rfi-skip-link" onClick={e => {
        e.preventDefault()
        const m = document.getElementById('main-content'); if (m) { m.focus(); m.scrollIntoView() }
      }}>{locale === 'de' ? 'Zum Inhalt springen' : 'Skip to content'}</a>
      {(() => { const overDarkHero = !scrolled && view === 'home'
      // Floating glass pill (live direction 2026-09-13, "wie bei n8n") - the
      // nav no longer runs flush edge-to-edge; it's inset from the top and
      // sides with rounded corners, so it reads as one distinct floating
      // element instead of a full-width bar. All existing elements/logic are
      // unchanged, just pushed further in - the transparent-over-hero vs.
      // solid-blur-elsewhere background logic above this block is untouched
      // (that contrast tuning was its own hard-won live feedback round), the
      // pill shape and inset now apply in both states.
      return (
      <div style={{ position: 'fixed', top: 'calc(14px + env(safe-area-inset-top))', left: 0, right: 0, zIndex: 100, display: 'flex', justifyContent: 'center', padding: mobile ? '0 10px' : '0 16px', pointerEvents: 'none' }}>
      {/* Reversed from the original transparent-at-top/solid-once-scrolled
          logic (live direction 2026-09-13): the floating pill should look
          like a solid, grounded object at rest, and only turn into frosted
          glass once scrolling brings page content up underneath it. Keyed on
          scroll position alone (any view), independent of `overDarkHero`
          (which still only drives the light-text-on-hero-photo logic below,
          unchanged). */}
      <nav style={{
        pointerEvents: 'auto', width: '100%', maxWidth: 1320,
        background: scrolled ? (theme === 'light' ? 'rgba(255,255,255,0.55)' : 'rgba(8,10,16,0.45)') : 'var(--nav-bg)',
        backdropFilter: scrolled ? 'blur(16px)' : 'none', WebkitBackdropFilter: scrolled ? 'blur(16px)' : 'none',
        border: `1px solid ${overDarkHero ? 'rgba(255,255,255,0.08)' : 'var(--nav-border)'}`,
        borderRadius: 18,
        boxShadow: scrolled ? '0 8px 32px rgba(0,0,0,0.28)' : '0 8px 24px rgba(0,0,0,0.16)',
        transition: 'background 0.3s, backdrop-filter 0.3s, border-color 0.3s, box-shadow 0.3s',
        // Phone (Simeon 01.11.): logo and name hug the left edge, toggles the right edge.
        padding: mobile ? '0 8px 0 4px' : '0 1.5rem',
        display: 'grid', gridTemplateColumns: 'auto 1fr auto', alignItems: 'center', columnGap: 12, height: '60px',
      }}>
        <a href={localeHref('/', locale)} onClick={e => { e.preventDefault(); navigateHome() }} style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', flexShrink: 0 }}>
          <picture>
            <source srcSet="/logo.webp" type="image/webp" />
            {/* Real bug fix, live report 2026-10-24: logo.png/.webp is 126x84 (3:2),
                not square - a 42x42 box + object-fit:contain was shrinking it down to an
                effective 42x28 with ~7px of dead transparent padding above and below,
                reading as smaller/off-centre next to the wordmark. Box now matches the
                asset's real aspect ratio exactly (48x32, still 3:2) so there's no wasted
                contain-padding, and a bit bigger than the old effective 42x28. */}
            <img src="/logo.png" alt="" style={{ width: 48, height: 32, objectFit: 'contain', flexShrink: 0 }} />
          </picture>
          <span style={{ fontWeight: 700, fontSize: 'var(--fs-body)', letterSpacing: '0.06em', color: overDarkHero ? '#e8e8f0' : 'var(--text)' }}>RFI-IRFOS</span>
          <EkgLine theme={theme} />
        </a>

        {/* Desktop nav - React inline styles can't do media queries, so gate on the useMobile() hook.
            Its own centre grid column + internal justify-content: center (live feedback
            2026-09-13, "die nav elemente müssen center aligned sein") - previously grouped
            with the locale/theme toggles in one right-hand flex block, which visibly pulled
            the links off-centre once the nav became a narrower floating pill instead of a
            full-width bar. */}
        <div onMouseLeave={armNavMenuClose} style={{ display: mobile ? 'none' : 'flex', gap: '1.75rem', alignItems: 'center', justifyContent: 'center' }}>
          {/* Live feedback 2026-08-14: pill treatment ("schaut billig aus") reverted
              back to plain text. Contrast against the hero photo (the original
              problem the pills were solving) is handled differently now: at the top
              of the page the nav is still transparent and sits on the hero, but the
              hero itself is always dark-toned regardless of site theme (see
              Hero.tsx) - so a fixed light color while unscrolled, falling back to
              the normal theme-following color once `scrolled` puts a solid
              theme-colored bar behind it, keeps these readable without a pill. */}
          {NAV_LINKS.map(n => {
            // n.href is a real path like "/world-model/" (both leading AND
            // trailing slash, see NAV_HREFS comment above) - slice(1) alone
            // left the trailing slash in place, so viewForSection() never
            // matched any of its exact-string checks and silently fell
            // through to 'home' for every link. That's what made every nav
            // item light up together on 'home' and none light up anywhere
            // else - fixed by stripping both slashes.
            const isActive = viewForSection(n.href.slice(1, -1)) === view
            return (
            <a key={n.href} href={localeHref(n.href, locale)} className="nav-link-u" style={{
              position: 'relative',
              color: isActive ? (overDarkHero ? '#e8e8f0' : 'var(--text)') : (overDarkHero ? '#a0a0b8' : 'var(--text2)'),
              fontSize: 'var(--fs-lead)', fontWeight: 700,
              textDecoration: 'none', letterSpacing: '0.04em',
              transition: 'color 0.18s',
              paddingBottom: 4,
            }}
              onMouseEnter={e => {
                e.currentTarget.style.color = overDarkHero ? '#e8e8f0' : 'var(--text)'
                const rect = e.currentTarget.getBoundingClientRect()
                // rects are in screen px, the fixed menu lays out in html-zoom units
                const zoom = parseFloat(getComputedStyle(document.documentElement).zoom) || 1
                armNavMenuOpen(n.key, (rect.left + rect.width / 2) / zoom)
              }}
              onMouseLeave={e => (e.currentTarget.style.color = isActive ? (overDarkHero ? '#e8e8f0' : 'var(--text)') : (overDarkHero ? '#a0a0b8' : 'var(--text2)'))}
              onClick={e => { e.preventDefault(); navigateTo(n.href) }}
              aria-current={isActive ? 'page' : undefined}>
              {n.label}
              {/* Soft animated underline for the active nav item (live feedback:
                  "kann man die anklicken und dann soll ne soft animierte underline
                  drunter erscheinen... dass man sieht wo man sich grad aktiv
                  befindet"). Shared layoutId means framer-motion animates it
                  sliding to the new position instead of popping in fresh each
                  time. var(--accent) so it's theme-aware, works in light mode too. */}
              {/* Simeon 23.11.2026: the framer layoutId slide had stopped animating (the span unmounted and
                  remounted, so the switch looked instant). Now every link keeps its own underline in the DOM,
                  and it grows from the middle to both sides: half strength on hover, full accent when active. */}
              <span className={`nav-underline${isActive ? ' is-active' : ''}`} aria-hidden="true" />
            </a>
            )
          })}
        </div>

        {/* display:contents - a real grid child here (even an empty wrapper)
            silently breaks the 3-column 'auto 1fr auto' grid above by
            adding a 4th implicit-track item, which is what pushed the
            locale/theme toggles out of place the first time this shipped
            (live bug report 2026-10-02, screenshot showed the whole header
            row mis-laid-out). display:contents removes this wrapper from
            grid participation entirely while keeping its mouse handlers -
            the actual panel inside is position:fixed anyway, so it never
            needed a grid slot to begin with. */}
        <div style={{ display: 'contents' }} onMouseEnter={armNavMenuStayOpen} onMouseLeave={armNavMenuClose}>
          <NavMegaMenu activeKey={hoveredNavKey} anchorX={navMenuAnchorX} t={t} onNavigate={navigateToMegaMenuItem} mobile={mobile} />
        </div>

        {/* Right-hand grid column: locale/theme toggles + mobile hamburger, grouped
            together now that the centre column above belongs to the nav links alone. */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifySelf: 'end' }}>
          {/* Theme + Contact - same 38x38 square, same radius, sit flush together as one
              pair (their own tight-gap group, not the wide nav-link gap). Theme toggle is
              deliberately minimal/neutral (ghost button, no color fill) - Contact is the one
              that's allowed to be loud, solid ACCENT fill with a white icon. */}
          {/* Live feedback 2026-08-14: "buttons in white mode must stay transparent"
              - var(--bg2) is a near-white solid fill in light theme, which read as
              two stark white squares floating on the hero photo. Idle state now
              transparent specifically in light theme; hover still fills for
              affordance, dark/hc keep their original ghost-grey fill throughout. */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {/* color/border follow overDarkHero same as NAV_LINKS above - these sit on
                the same always-dark hero photo unscrolled, so var(--text2) (tuned for
                a white light-theme background) went near-invisible there (live bug
                report: "DE and theme button in whitemode have unreadable grey font"). */}
            <a href={altLocaleHref(typeof window === 'undefined' ? '/' : window.location.pathname, locale === 'de' ? 'en' : 'de')} hrefLang={locale === 'de' ? 'en' : 'de'} onClick={e => localeLinkClick(e, toggleLocale)} title={t.nav.localeTitle(LOCALE_LABEL[locale])} aria-label={t.nav.localeAria(LOCALE_LABEL[locale])} style={{
              width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: theme === 'light' ? 'transparent' : 'var(--bg2)',
              color: overDarkHero ? '#a0a0b8' : 'var(--text2)',
              border: `1px solid ${overDarkHero ? 'rgba(255,255,255,0.18)' : 'var(--border)'}`, borderRadius: 8,
              cursor: 'pointer', textDecoration: 'none', transition: 'background 0.15s, color 0.15s, border-color 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.color = overDarkHero ? '#e8e8f0' : 'var(--text)' }}
              onMouseLeave={e => { e.currentTarget.style.background = theme === 'light' ? 'transparent' : 'var(--bg2)'; e.currentTarget.style.color = overDarkHero ? '#a0a0b8' : 'var(--text2)' }}>
              <LocaleIcon locale={locale} />
            </a>
            <button onClick={cycle} title={t.nav.themeTitle(t.nav.themeLabel[theme])} aria-label={t.nav.themeAria(t.nav.themeLabel[theme])} style={{
              width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: theme === 'light' ? 'transparent' : 'var(--bg2)',
              color: overDarkHero ? '#a0a0b8' : 'var(--text2)',
              border: `1px solid ${overDarkHero ? 'rgba(255,255,255,0.18)' : 'var(--border)'}`, borderRadius: 8,
              cursor: 'pointer', transition: 'background 0.15s, color 0.15s, border-color 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.color = overDarkHero ? '#e8e8f0' : 'var(--text)' }}
              onMouseLeave={e => { e.currentTarget.style.background = theme === 'light' ? 'transparent' : 'var(--bg2)'; e.currentTarget.style.color = overDarkHero ? '#a0a0b8' : 'var(--text2)' }}>
              <ThemeIcon t={theme} />
            </button>
            {/* Kundenportal-Login (Simeon 11.11.2026): nur ein Login-Symbol (Pfeil in Kasten, seit 18.11.2026 statt des Profil-Männchens) im Stil der Schalter; öffnet den Login-Screen (gesperrte Felder, Early-Access-Anfrage, Demo-Vorschau). Das Portal selbst ist von hier aus nicht erreichbar. */}
            {/* Back in the top bar on phones too (Simeon 23.11.2026): the tab bar slot went to Services. */}
            {(
            <button type="button" onClick={() => setLoginOpen(true)} data-testid="nav-portal" title={t.login.navLabel} aria-label={t.login.navLabel} aria-haspopup="dialog" style={{
              width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: theme === 'light' ? 'transparent' : 'var(--bg2)',
              color: overDarkHero ? '#a0a0b8' : 'var(--text2)',
              border: `1px solid ${overDarkHero ? 'rgba(255,255,255,0.18)' : 'var(--border)'}`, borderRadius: 8,
              cursor: 'pointer', textDecoration: 'none', transition: 'background 0.15s, color 0.15s, border-color 0.15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg3)'; e.currentTarget.style.color = overDarkHero ? '#e8e8f0' : 'var(--text)' }}
              onMouseLeave={e => { e.currentTarget.style.background = theme === 'light' ? 'transparent' : 'var(--bg2)'; e.currentTarget.style.color = overDarkHero ? '#a0a0b8' : 'var(--text2)' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /></svg>
            </button>
            )}
            {/* Standalone nav mail-icon button removed entirely (live feedback) -
                "Submit" is already in NAV_LINKS and points at the same consolidated
                contact/disclosure section, so this was a second, visually louder
                route to the identical destination. */}
          </div>

        </div>
      </nav>
      </div>
      ) })()}

      <main id="main-content" tabIndex={-1} className={leftFirstView.current ? 'rfi-view-stage' : 'rfi-view-stage rfi-view-stage--first'} key={view}>
        {view === 'home' && <>
          <HeroSection mobile={mobile} theme={theme} onOpenPortal={() => setLoginOpen(true)} onOpenCompliance={() => setComplianceOpen(true)} />
          <IntegrationsSection />
          <AgentConnectSection />
          <AppPrivacySection />
          <CoopPartnersSection mobile={mobile} />
          <SubmitSection mobile={mobile} tipForm={tipForm} setTipForm={setTipForm} tipFormState={tipFormState} submitTip={submitTip} />
        </>}

        {/* Research lives on its own page (Simeon 11.11.2026): the eight areas and their modals
            made the landing page too dense. ResearchSection carries id="research" itself. */}
        {view === 'research' && <div className="rfi-view-panel">
          <ResearchSection page={!initialDocSlug} onOpenDoc={openDoc} />
        </div>}

        {view === 'world-model' && <section id="world-model" className="rfi-view-panel">
          <WorldModelSection onRequestEarlyAccess={() => { beacon('world_model_access_open'); setTipForm(p => ({ ...p, topic: 'DINGIR API access' })); setTipFormState(st => (st === 'sending' ? st : 'idle')); setEarlyModalOpen(true) }} />
        </section>}

        {view === 'squad' && <section id="squad" className="rfi-view-panel">
          <SquadSection />
        </section>}

        {view === 'evidence' && evidenceMods && <section id="evidence" className="rfi-view-panel">
          <evidenceMods.tr.TrackRecordSection
            mobile={mobile} theme={theme} ledgerFired={ledgerFired} ledgerRef={ledgerRef}
            searchQuery={searchQuery} setSearchQuery={setSearchQuery}
            activeStatus={activeStatus} setActiveStatus={setActiveStatus}
            activeSev={activeSev} setActiveSev={setActiveSev}
            sortBy={sortBy} setSortBy={setSortBy}
            openDD={openDD} setOpenDD={setOpenDD}
            setReportModal={setReportModal}
            setIntelModal={setIntelModal}
            onNavigateAccess={() => navigateToOffer('security')}
            focusTargets={reportFocus}
            onShowFullLedger={() => setReportFocus(null)}
            demoteHeading={!!initialReportSlug}
          />
          {!reportFocus && <evidenceMods.proof.ProofSection setReportModal={setReportModal} />}
        </section>}

        {view === 'service' && initialLanding && <section id="service" className="rfi-view-panel">
          <Suspense fallback={null}><LandingBody slug={initialLanding} locale={locale === 'de' ? 'de' : 'en'} onAsk={label => { beacon('landing_ask_open:' + initialLanding); setTipForm(p => ({ ...p, topic: `Frage zu ${label}` })); setTipFormState(st => (st === 'sending' ? st : 'idle')); setAskLabel(label) }} /></Suspense>
        </section>}

        {view === 'services' && <section id="services" className="rfi-view-panel">
          <ServicesHubSection t={t} group={serviceGroup} onOpen={openServicePath} />
        </section>}

        {view === 'data-solutions' && <section id="data-solutions" className="rfi-view-panel">
          <DataSolutionsSection onContact={() => selectTier('Data Solutions')} onNavigateAccessData={() => navigateToOffer('data')} />
        </section>}

        {view === 'access' && <section id="access" className="rfi-view-panel">
          <PricingSection onSelectTier={selectTier} onCheckout={handleCheckout} onOpenLogin={() => setLoginOpen(true)} />
          {/* Earned listing (Simeon 30.11.2026), followed link back to the list that names us. */}
          <p className="rfi-listed"><a href="https://europeanpurpose.com/category/compliance-automation-software" target="_blank" rel="noopener" className="rfi-inline-link" style={{ color: 'var(--accent-text)', textDecoration: 'none', fontWeight: 600 }}>{locale === 'de' ? 'Von European Purpose unter den europäischen Alternativen zu Vanta, Drata und Secureframe gelistet (2026)' : 'Listed by European Purpose among the European alternatives to Vanta, Drata and Secureframe (2026)'}</a></p>
        </section>}
      </main>


      {/* FOOTER */}
      {/* Live feedback 2026-08-14: with the repo directory added below, the page
          backdrop showing through made the ~110 small monospace links close to
          unreadable ("erschmal darf der hintergrund da nicht durchscheinen unten
          sonst sieht man ja ganix") - same solid-surface token used everywhere
          else on the site for text sitting over the photo backdrop. */}
      {/* Live feedback 2026-08-14: "an even darker tint behind all and above the
          BG would work even better" - dark/hc now go flat black instead of the
          slightly-lighter --glass-bg-solid token; light theme keeps that token
          since a dark tint would be backwards there. */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '40px 2rem 28px', textAlign: 'center', background: theme === 'light' ? 'var(--glass-bg-solid)' : '#000000' }}>
        {/* Rebuilt as a dense link directory (live feedback 2026-08-14, relayed
            from Laura via Simeon: "wir sollten wie alle unsere arbeit da rein
            tun" - link every public RFI-IRFOS repo, not just the three curated
            footer groups; layout/density inspired by Palantir's footer
            screenshot, wording is our own throughout). Two-part layout per
            follow-up feedback ("die LEGAL pages und des alles LINKS
            untereinander, und der rest daneben... das soll schon logik habe"):
            Legal/Company/Research stack as ONE narrow column on the far left
            (not three independent flex items that could wrap anywhere), the
            two repo directories fill the rest of the width to its right.
            maxWidth dropped entirely (live feedback: "wieso nehmen wir nicht
            den kompletten space die ganze breite... man könnte literally alle
            spalten nebeneinander schreiben") - every other section on this
            page caps at 1320 because they hold prose/cards meant to stay
            readable at a fixed width, but a link directory has the opposite
            goal: more width means more columns fit side by side instead of
            wrapping into a tall single-column scroll. */}
        <div style={{ display: 'flex', gap: '1.1rem', alignItems: 'flex-start', marginBottom: 0, textAlign: 'left' }}>
          {/* Simeon 2026-10-31: four groups stacked in one 170px column made the left side far
              taller than the directory to its right (big empty band below it). Desktop now lays the
              groups out in two columns, tagline below both. Simeon 2026-11-10: Company | Research on top,
              Services | Legal below (column flow: Company, Services, Research, Legal). */}
          {/* Simeon 22.11.2026: Company | Research | Legal side by side on top, the two service groups below,
              same on phone and desktop (six-column grid, top groups span 2, service groups span 3). Desktop block 422px
              (Simeon 22.11.: divider a little further right, order Company, Legal, Research):
              desktop tracks are max-content columns with two equal 1fr gaps, so the space between the three groups is the
              same in both languages (Legal sat closer to Company with fixed tracks); Services spans all five. */}
          <div style={{ flex: mobile ? '1 1 auto' : '0 0 auto', alignSelf: 'stretch', display: 'grid', gridTemplateColumns: mobile ? 'repeat(6, minmax(0, 1fr))' : 'max-content 1fr max-content 1fr max-content', width: mobile ? undefined : 422, columnGap: mobile ? '0.9rem' : 0, rowGap: 26, alignContent: 'start' }}>
            {/* FIXED (live bug report, mobile Chrome screenshot, 2026-08-16): this
                footer is a dense, desktop-oriented link directory (Legal/Company/
                Research column + a wide grid of Systems zones/Repositories/Crates
                columns off to its right, see the comment further down) with no
                mobile handling at all - on a narrow viewport every one of those
                fixed/minmax(100px,...) grid columns tried to render side by side
                anyway, "total kaputt" per the live report. Mobile now shows only
                the Legal/compliance group (Impressum/Datenschutz/AGB/Security/
                Standards - the group this footer's own data already calls
                `t.footer.groups.legal`) plus the WKO badge/tagline/copyright block
                that was already living in this same column; Company (team/careers/
                docs/github) and Research (anchors + methodology) collapse out,
                and the entire right-side Systems/Repositories/Crates directory
                below is skipped outright (see `{!mobile && (...)}` further down) -
                that whole grid is internal tooling/repo sprawl, not anything a
                mobile visitor came to the footer looking for. Desktop is
                unchanged (full directory, same as before). */}
            {(
              [
                {
                  heading: t.footer.groups.company.heading, span: 2, col: 1, links: [
                    // Lighthouse round 32 (2026-10-31): the footer, where people look for a
                    // way to get in touch, had no free check and no pricing link at all.
                    { label: t.footer.groups.company.links.freeCheck, href: '/#domain-check' },
                    { label: t.footer.groups.company.links.pricing, href: '/access/' },
                    { label: t.footer.groups.company.links.team, href: '/team/' },
                    // Transparenz (Simeon 30.11.2026): Jahresabschlüsse als HTML-Seite, damit Suchmaschinen und KI sie lesen können.
                    { label: t.footer.groups.company.links.transparency, href: '/transparency/' },
                    { label: t.footer.groups.company.links.careers, href: 'mailto:career@rfi-irfos.com' },
                    { label: t.footer.groups.company.links.docs, href: 'https://docs.rfi-irfos.com' },
                    // Social profiles (LinkedIn, YouTube, Instagram, Facebook, TikTok, GitHub) live in the
                    // icon row below (Simeon 2026-11-10: "brauchts ja diese extra links nicht"); the back-links
                    // Lighthouse R83 asked for are still there, as rel="me" anchors.
                  ],
                },
                {
                  heading: t.footer.groups.research.heading, span: 2, col: 3, links: [
                    { label: t.footer.groups.research.links.research, href: '/research/' },
                    { label: t.footer.groups.research.links.trackRecord, href: '/evidence/' },
                    { label: t.footer.groups.research.links.methodology, href: '/methodology/' },
                    // /humanrights/ left the footer and the sitemap 2026-11-30 (Simeon: track inactive); the page itself stays reachable.
                    { label: t.footer.groups.research.links.albert, href: 'https://albert.rfi-irfos.com/' },
                    // Film watch pages (static, public/<route>/film/): real links so crawlers and visitors reach all four.
                    { label: locale === 'de' ? 'The Squad Film' : 'The Squad film', href: '/squad/film/' },
                    { label: locale === 'de' ? 'DINGIR Film' : 'DINGIR film', href: '/world-model/film/' },
                  ],
                },
                {
                  heading: t.footer.groups.legal.heading, span: 2, col: 5, links: [
                    { label: t.footer.groups.legal.links.impressum, href: '/impressum/' },
                    { label: t.footer.groups.legal.links.datenschutz, href: '/datenschutz/' },
                    { label: t.footer.groups.legal.links.agb, href: '/agb/' },
                    { label: t.footer.groups.legal.links.security, href: '/security/' },
                    // Standards left the footer (Simeon 22.11.2026, columns even): all 15 landing pages link it in their text.
                    { label: 'FAQ', href: '/faq/' },
                  ],
                },
                servicesGroup,
              ]
            ).map(group => (
              <div key={group.heading} style={{ display: 'flex', flexDirection: 'column', gap: 9, gridColumn: mobile ? `span ${group.span}` : ('col' in group ? String(group.col) : '1 / -1'), minWidth: 0, hyphens: 'auto',
                // grey rule above Services, same as above the foot (Simeon 22.11.2026)
                ...('cols' in group ? { borderTop: '1px solid var(--border)', paddingTop: 22, marginTop: -4 } : {}) }}>
                <p style={{ fontSize: 'var(--fs-label)', color: 'var(--text2)', fontWeight: 700, margin: '0 0 2px' }}>{group.heading}</p>
                <div style={'cols' in group ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gridAutoFlow: 'column', gridTemplateRows: `repeat(${Math.ceil(group.links.length / 2)}, auto)`, columnGap: 12, rowGap: 9 } : { display: 'contents' }}>
                {group.links.map(l => (
                  <a key={l.label} href={localeHref(l.href, locale)} style={{ color: 'var(--text3)', fontSize: 'var(--fs-small)', textDecoration: 'none' }}
                    onMouseEnter={e => (e.currentTarget.style.color = TEAL)}
                    onMouseLeave={e => (e.currentTarget.style.color = '#7a7aa0')}
                    onClick={e => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                      // Research/Track Record used to be bare `#research`/`#track-record`
                      // in-page anchors (found 2026-09-25 sweep - same defect class as the
                      // NAV_HREFS fix above: invisible to a crawler's link graph, and
                      // actually broken for Track Record specifically whenever clicked
                      // from any view other than 'evidence', since id="track-record" only
                      // exists in the DOM once that view is already showing). Hrefs are now
                      // the real paths ('/research/', '/evidence/') so a crawler can follow
                      // them; a left-click still goes through the same in-app view switch
                      // as the top nav (navigateTo), then scrolls to the specific in-page
                      // section rather than just the view's top.
                      const target = l.href.replace(/^\/|\/$/g, '')
                      // Data Solutions left the top nav (2026-10-23, product-led-growth flow):
                      // it lives here in the footer and opens the same view as before.
                      // The free check is an in-page anchor on home: plain navigation, the
                      // mount-time #domain-check jump above handles the scroll.
                      if (l.href.includes('#')) return
                      // Static watch pages outside the SPA: normal navigation.
                      if (l.href.endsWith('/film/')) return
                      if (target === 'data-solutions' || target === 'access') {
                        e.preventDefault()
                        navigateTo(target)
                        return
                      }
                      if (target === 'research') {
                        e.preventDefault()
                        navigateTo(target)
                        return
                      }
                      // The footer link is /evidence/ since the Evidence rename (the old 'track-record'
                      // slug alone left this click on the generic pushState path below, which changed
                      // the URL but never the view: Simeon 18.11.2026, "Ledger lädt nicht mehr").
                      if (target === 'evidence' || target === 'track-record') {
                        e.preventDefault()
                        navigateTo(target)
                        requestAnimationFrame(() => document.getElementById('track-record')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
                        return
                      }
                      // Client-side into a legal page too now (2026-08-19, live
                      // feedback: entering was still a full reload while every
                      // OTHER leg of the trip - legal<->legal, legal->home -
                      // already went client-side: "it feels totally broke like
                      // hard reload... not smooth going from main page into any
                      // of legal pages"). A bare "/slug" href is exactly the
                      // legal/reference routes (impressum, datenschutz, agb,
                      // security, standards, team, methodology) - external
                      // (https://…), mailto:, and in-page #anchor hrefs all
                      // fail this check and fall through to normal navigation
                      // unchanged, so this only touches the routes that
                      // actually go through App.tsx's slug state.
                      if (!l.href.startsWith('/') || l.href.startsWith('//')) return
                      e.preventDefault()
                      history.pushState(null, '', localeHref(l.href, locale))
                      window.dispatchEvent(new PopStateEvent('popstate'))
                    }}>
                    {l.label}
                  </a>
                ))}
                </div>
              </div>
            ))}
            {/* Tagline + copyright live in the Legal column itself (live feedback
                2026-08-15: "das betten wir auch in diesem linken part ein, ganz
                links"). WKO badge removed 2026-08-17 - registered trademark, no
                written authorization (WKO Abt. Recht und Organe, deadline
                2026-08-21); membership alone does not license logo use. */}
            {/* Order is deliberate (2026-08-18, live feedback): grey legal line on
                top, the green tagline as the column's bottom-most anchor - "core
                doctrine" is a description of the tagline's role, not a separate
                line; taglineAttribution ("RFI-IRFOS × Emergent Interaction Lab,
                core doctrine") was a literal third line here and is now purged
                entirely, not just relocated. */}
            {/* Simeon 01.11.: the copyright sits at the bottom of this left column, inside the divider,
                level with the divider's lower end, instead of a separate full-width row below. */}
            {/* Simeon 22.11.2026: grey rule above the foot, icons and copyright centred in the block. */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14, marginTop: 4, paddingTop: 22, borderTop: '1px solid var(--border)', gridColumn: '1 / -1' }}>
              {/* Footer foot, top to bottom (Simeon 2026-11-10): social icons, copyright (the core doctrine line lives on /standards/). */}
              <nav aria-label={t.footer.socialAria} data-testid="footer-socials" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                {SOCIAL_PROFILES.map(p => (
                  <a key={p.key} href={p.href} target="_blank" rel="me noopener" aria-label={p.label} title={p.label}
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 38, height: 38, borderRadius: 8, border: '1px solid var(--border)', color: 'var(--text2)', textDecoration: 'none' }}>
                    <SocialGlyph k={p.key} />
                  </a>
                ))}
              </nav>
              <p style={{ fontSize: 'var(--fs-label)', color: 'var(--text2)', margin: 0, lineHeight: 1.6 }}>
                {t.footer.copyright}
              </p>
            </div>
          </div>
          {/* Divider + the full Systems/Repositories/Crates directory are desktop-
              only (see the mobile-condensation comment above) - nothing to divide
              once the right-hand side isn't rendering on mobile at all. */}
          {!mobile && (<>
          {/* Divider hugs the Legal column tighter now (live feedback 2026-08-15:
              "muss direkt ans legal ran, mehr nach links") - the outer flex gap
              was shrunk to 1.1rem for this side, with the larger gap restored via
              marginLeft on the zones container below instead of a shared gap.
              Bumped to 2px + var(--text4) (a visibly stronger grey than the
              --border hairline token) per the same feedback ("bissl mehr grauer,
              dann siehst das"). alignSelf: 'stretch' lets it span the full height
              of whichever side ends up taller instead of a fixed height. */}
          <div aria-hidden="true" style={{ alignSelf: 'stretch', width: 2, background: 'var(--text4)' }} />
          {/* Restructured 2026-08-15 (live feedback, four times - the previous
              flex-wrap version left an ugly uneven gap between the "Repositories"
              multi-column block and "Crates", not a clean row): "alles soll in
              einer Linie sein... spaltenweise wie ne Excel." True CSS grid now -
              every column (the four System Card zones, four Repositories chunks,
              two Crates chunks) is a flat sibling grid item, same width, same top
              edge, no flex-wrap gap math. Repositories/Crates are pre-chunked
              into N literal arrays (splitRepoColumns below) instead of relying on
              CSS column-count, which is what produced the uneven flow. Only the
              first chunk of a multi-column group gets a heading; the rest stay
              blank so the group still reads as one wide section, not N repeated
              labels. */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${ZONE_TOTAL_COLUMNS + FOOTER_REPO_COLUMNS.length + FOOTER_CRATE_COLUMNS.length}, minmax(0, 1fr))`,
            gridTemplateRows: 'auto 1fr', columnGap: '1.6rem', rowGap: 9, flex: '1 1 auto', marginLeft: '1.9rem',
            maxWidth: '100%', overflowX: 'hidden',
          }}>
            {/* Explicit gridColumn/gridRow placement (live feedback 2026-08-15:
                "repositories header is still above the first column, not
                between the second and third in the middle") - the previous
                version rendered "Repositories"/"Crates" as the heading of ONLY
                their group's first per-column div, not spanning the whole
                group. Headings are now their own grid items in row 1 spanning
                their full column count. Left-aligned like the zone headings
                (live feedback 2026-08-17: "repositories auch left aligned,
                schaut doch schöner aus"). Every heading
                also gets the same soft border-bottom as the rest of the
                site's hairline dividers (var(--border)) per "underline each
                of those headers... same soft grey line". */}
            {ZONE_ORDER.map(zone => (
              <p key={`zh-${zone}`} style={{
                gridColumn: `${ZONE_COL_START[zone]} / span ${zoneCols(zone)}`, gridRow: 1, fontSize: 'var(--fs-label)', color: 'var(--text2)', fontWeight: 700,
                margin: 0, paddingBottom: 8, borderBottom: '1px solid var(--border)',
              }}>{ZONE_LABELS[zone][locale]}</p>
            ))}
            <p style={{
              gridColumn: `${ZONE_TOTAL_COLUMNS + 1} / span ${FOOTER_REPO_COLUMNS.length}`, gridRow: 1, fontSize: 'var(--fs-label)', color: 'var(--text2)', fontWeight: 700,
              margin: 0, paddingBottom: 8, borderBottom: '1px solid var(--border)',
            }}>Repositories</p>
            <p style={{
              gridColumn: `${ZONE_TOTAL_COLUMNS + 1 + FOOTER_REPO_COLUMNS.length} / span ${FOOTER_CRATE_COLUMNS.length}`, gridRow: 1, fontSize: 'var(--fs-label)', color: 'var(--text2)', fontWeight: 700,
              margin: 0, paddingBottom: 8, borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap',
            }}>Crates (crates.io)</p>

            {/* One <div> per grid column, not per zone: a zone with zoneCols > 1
                is chunked the same way Repositories already is, so its entries
                stay flat siblings on the shared grid rather than wrapping inside
                a single track. */}
            {ZONE_ORDER.flatMap(zone =>
              splitIntoColumns(SYSTEMS.filter(s => s.zone === zone), zoneCols(zone)).map((chunk, ci) => (
                <div key={`${zone}-${ci}`} style={{ gridColumn: ZONE_COL_START[zone] + ci, gridRow: 2, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {chunk.map(s => (
                    <button key={s.key} onClick={() => setSystemModal(s.key)} style={{
                      display: 'block', textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                      font: 'inherit', color: 'var(--text3)', fontSize: 'var(--fs-small)', lineHeight: 'var(--lh-body)',
                    }}
                      onMouseEnter={e => (e.currentTarget.style.color = TEAL)}
                      onMouseLeave={e => (e.currentTarget.style.color = '#7a7aa0')}>
                      {s.name}
                    </button>
                  ))}
                </div>
              ))
            )}
            {FOOTER_REPO_COLUMNS.map((col, i) => (
              <div key={`repo-${i}`} style={{ gridColumn: ZONE_TOTAL_COLUMNS + 1 + i, gridRow: 2, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {col.map(r => (
                  <button key={r.key} onClick={() => setSystemModal(r.key)} style={{
                    display: 'block', textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                    font: 'inherit', color: 'var(--text3)', fontSize: 'var(--fs-small)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}
                    onMouseEnter={e => (e.currentTarget.style.color = TEAL)}
                    onMouseLeave={e => (e.currentTarget.style.color = '#7a7aa0')}>
                    {r.n}
                  </button>
                ))}
              </div>
            ))}
            {FOOTER_CRATE_COLUMNS.map((col, i) => (
              <div key={`crate-${i}`} style={{ gridColumn: ZONE_TOTAL_COLUMNS + 1 + FOOTER_REPO_COLUMNS.length + i, gridRow: 2, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {col.map(r => (
                  <button key={r.key} onClick={() => setSystemModal(r.key)} style={{
                    display: 'block', textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                    font: 'inherit', color: 'var(--text3)', fontSize: 'var(--fs-small)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}
                    onMouseEnter={e => (e.currentTarget.style.color = TEAL)}
                    onMouseLeave={e => (e.currentTarget.style.color = '#7a7aa0')}>
                    {r.n}
                  </button>
                ))}
                {i === FOOTER_CRATE_COLUMNS.length - 1 && (
                  <a href={CRATES_IO_PROFILE} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text3)', fontSize: 'var(--fs-label)', textDecoration: 'underline', textUnderlineOffset: 2, marginTop: 4 }}>
                    {locale === 'de' ? 'alle Pakete →' : 'all packages →'}
                  </a>
                )}
              </div>
            ))}
          </div>
          </>)}
        </div>
        {systemModalExit.rendered && <SystemCardModal systemKey={systemModalExit.rendered} closing={systemModalExit.closing} onClose={() => setSystemModal(null)} onNavigate={setSystemModal} />}
      </footer>
      {/* Simeon 01.11.: on phones the hamburger drawer covered half the page and squeezed its
          CTA, so mobile gets an app-style tab bar instead: the four views plus Home in the middle.
          The spacer keeps the footer's last line clear of the fixed bar. */}
      {mobile && <div aria-hidden="true" style={{ height: 'calc(88px + env(safe-area-inset-bottom))' }} />}
      {mobile && <MobileTabBar view={view} locale={locale} links={NAV_LINKS} onNavigate={navigateTo} />}
      {mobile && <InstallPrompt locale={locale} blocked={cookieBannerOpen} />}
      {checkoutFail && <FailToast message={t.alerts.checkoutUnavailable} mailSubject={`Checkout: ${checkoutFail}`}
        mailBody={`Tier: ${checkoutFail}`} onClose={() => setCheckoutFail(null)} />}
      {cookieBannerOpen && (
        // background/border/box-shadow come from .rfi-glass-flat now, not hand-rolled per
        // theme - that inline duplication only ever branched dark-vs-not-dark, so it silently
        // fell back to the light gradient under data-theme="hc" instead of the canonical
        // opaque-black/no-weave AAA treatment index.css already defines for hc. The shared
        // class is the single source of truth for all three themes; text still branches
        // explicitly below because, unlike the checkout modal, this surface's background
        // really does flip light/dark and can't just hardcode one text color.
        // rfi-glass-solid on top: this banner reads as a solid carbon plate, not the
        // translucent material the rest of the site uses - .rfi-glass-flat alone made it
        // 52% see-through (feedback 2026-08-06), so the opaque variant overrides just the
        // background while keeping the same theme-correct border/shadow/hc handling.
        <div ref={bannerRef} className="rfi-glass-flat rfi-glass-solid rfi-cookie-plate" style={{
                  position: 'fixed', left: 16, right: 16, bottom: mobile ? 'calc(92px + env(safe-area-inset-bottom))' : 36, zIndex: 200,
                  // Text stacked in three lines on the left, buttons to the right of it; the plate hugs its content (Simeon 24.11.).
                  width: 'fit-content', maxWidth: 900, margin: '0 auto',
                  borderRadius: 12,
                  padding: '20px 24px',
                  display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap',
                  transform: bannerClosing ? 'scale(0.85)' : footerInView ? 'translateY(14px)' : 'none',
                  opacity: bannerClosing || footerInView ? 0 : 1,
                  pointerEvents: footerInView ? 'none' : undefined,
                  transition: bannerClosing ? 'transform 0.24s ease-in, opacity 0.24s ease-in' : 'transform 0.4s cubic-bezier(.2,.7,.2,1), opacity 0.4s ease',
                  // Orange glow so the banner stands out until it is closed (Simeon 18.11.).
                  boxShadow: '0 0 0 1px rgba(255,138,40,0.32), 0 0 18px 2px rgba(255,138,40,0.2), 0 0 64px 10px rgba(255,110,20,0.11)',
                }}>
                  <p style={{ margin: 0, flex: '1 1 320px', fontSize: 'var(--fs-small)', color: theme === 'light' ? '#000000' : '#ffffff', fontWeight: 'bold', lineHeight: 'var(--lh-body)' }}>
                    {t.cookieBanner.text}
                    <span style={{ display: 'block' }}>{t.cookieBanner.noCookies}</span>
                    <span style={{ display: 'block', fontSize: 'var(--fs-label)', color: theme === 'light' ? '#000000' : '#ffffff', marginTop: 4, fontWeight: 'normal' }}>
                      {t.cookieBanner.subtext}
                    </span>
                  </p>
                  <div style={{ display: 'flex', gap: 8, flex: 'none' }}>
                    <button
                      onClick={() => {}}
                      className="btn-frost"
                      style={{
                        borderRadius: 8, padding: '9px 16px', fontSize: 'var(--fs-small)', fontWeight: 700, cursor: 'pointer',
                      }}
                    >
                      <IconMoodSmile size={15} stroke={2} aria-hidden />{t.cookieBanner.doesNothing}
                    </button>
                    <button
                      onClick={dismissCookieBanner}
                      className="fx-cta-glass"
                      style={{
                        borderRadius: 8, padding: '9px 16px', fontSize: 'var(--fs-small)', fontWeight: 700, cursor: 'pointer',
                      }}
                    >
                      <IconCheck size={15} stroke={2} aria-hidden />{t.cookieBanner.close}
                    </button>
                  </div>
                </div>
      )}

      {socModalOpen && <ManagedSocModal tipForm={tipForm} setTipForm={setTipForm} tipFormState={tipFormState} submitTip={submitTip} onClose={() => setSocModalOpen(false)} />}
      {askLabel && <ManagedSocModal tipForm={tipForm} setTipForm={setTipForm} tipFormState={tipFormState} submitTip={submitTip} onClose={() => setAskLabel(null)} testId="landing-ask-modal" title={locale === 'de' ? `Frage zu ${askLabel}` : `Question about ${askLabel}`} sub={locale === 'de' ? 'Ein Ingenieur antwortet Ihnen persönlich per E-Mail.' : 'An engineer replies to you in person by e-mail.'} />}
      {earlyModalOpen && <ManagedSocModal tipForm={tipForm} setTipForm={setTipForm} tipFormState={tipFormState} submitTip={submitTip} onClose={() => setEarlyModalOpen(false)} title={t.worldModel.earlyAccess.cta} sub={t.worldModel.earlyAccess.formNote} testId="early-access-modal" />}
      {loginOpen && <LoginPreview t={t} onClose={() => setLoginOpen(false)} onRequestAccess={() => handleCheckout('review_starter')} busy={checkoutLoading === 'review_starter'} />}
      {complianceOpen && <LoginPreview view="compliance" t={t} onClose={() => setComplianceOpen(false)} onRequestAccess={() => handleCheckout('review_pro')} busy={checkoutLoading === 'review_pro'} />}
    </div>
  )
}
