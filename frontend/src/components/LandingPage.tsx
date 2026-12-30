// Body of the search-facing landing pages (2026-10-31, see landingPages.ts for the why and
// the content rules). Rendered inside LegalPage's shell (back button, locale toggle, footer
// identity line) because that is the simplest existing pattern for a standalone prerendered
// route (App.tsx LEGAL_SLUGS + LegalPage META + prerender ROUTES/LOCALIZED_ROUTES).
// Everything page-specific lives in landingPages.ts.
//
// Layout (Zabih + Simeon 2026-11-22): every service page is a showcase page in the same
// language as Data Solutions (hero, icon card grids, section heads, embedded Quick Check),
// no longer a wall of text with a row of fourteen pills on top. The data-* classes come
// from App.css and are shared with DataSolutions.tsx on purpose: one look for every
// product page. Body text stays at full contrast: these pages carry the offer itself, and
// important information must not sit in grey text (binding style rule).
import React, { useEffect, useMemo } from 'react'
import { FaqItem } from './FaqItem'
import { faqPlain } from '../lib/faqText'
import { upsertJsonLd, breadcrumbJsonLd, faqPageJsonLd, landingServiceJsonLd } from '../lib/structuredData'
import { landingDoc, localePath, type LandingLocale, type LandingSlug, type ServiceLandingSlug } from './landingPages'
import { BuyerGuideBody } from './BuyerGuides'
import { AREA_FAQ, type AreaFaqId } from './areaFaq'
import { InitialReviewFlow } from './sections/InitialReviewFlow'
import { BackToArea } from './sections/ServicesHub'
import { Reveal } from './sections/shared'
import { SHOWCASE } from './serviceShowcase'
import { ShowcaseTop } from './ServiceShowcase'
import auditStats from '../content/auditStats.json'
import { DEMO_START_URL, addDemoFrom } from '../lib/demoInstance'
import {
  IconDeviceMobile, IconLock, IconCertificate, IconRadar2, IconRobot, IconHeadset, IconListCheck, IconWorldSearch, IconBug, IconApi,
  IconCloudLock, IconCode, IconTool, IconMapPin, IconShieldCheck, IconFileSearch, IconKey, IconServer, IconGitBranch, IconClock,
  IconCircleCheck, IconBook, IconMessageQuestion, IconBuildingFortress, IconTruckDelivery,
} from '@tabler/icons-react'

const ICONS: Record<ServiceLandingSlug, typeof IconLock> = {
  'app-security-audit': IconDeviceMobile, 'gdpr-app-audit': IconLock, 'nis2-software-vendors': IconCertificate, 'app-tracker-sdk-check': IconRadar2,
  'ai-app-privacy-audit': IconRobot, 'managed-soc': IconHeadset, 'compliance-automation': IconListCheck, 'domain-security-test': IconWorldSearch,
  'penetration-testing': IconBug, 'api-security-testing': IconApi, 'cloud-security-assessment': IconCloudLock, 'secure-code-review': IconCode, 'vulnerability-remediation': IconTool, 'it-security-graz': IconMapPin, 'nis2-consulting': IconCertificate,
  'ai-llm-security-testing': IconRobot, 'security-architecture-review': IconBuildingFortress, 'threat-intelligence': IconRadar2, 'vendor-risk-management': IconTruckDelivery, 'vanta-remediation': IconTool,
}

// One icon per bullet card, by position. The bullets are sentences from landingPages.ts
// (surfaces, controls, deliverables), so the icons mark the card and carry no meaning of
// their own; the sentence does.
const CARD_ICONS = [IconShieldCheck, IconKey, IconServer, IconGitBranch, IconCloudLock, IconClock, IconFileSearch, IconCircleCheck]

// Columns per card count so no row ends with a lonely card (5 = 3+2 centred, 7 = 4+3, 10 = 5+5).
function colsFor(n: number) { return n <= 4 ? n : n === 7 || n === 8 ? 4 : n === 10 ? 5 : 3 }
const gridVars = (n: number) => ({ ['--cols' as string]: String(colsFor(n)) }) as React.CSSProperties

type Block = { kind: 'cards'; h2: string; p: readonly string[]; ul: readonly string[] } | { kind: 'text'; rows: { h2: string; p: readonly string[] }[] }

const A: React.CSSProperties = { color: 'var(--accent-text)', textDecoration: 'none', fontWeight: 600 }
const SECONDARY: React.CSSProperties = { display: 'inline-block', marginTop: 28, padding: '13px 21px', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontWeight: 700, textDecoration: 'none' }



function ServiceLandingBody({ slug, locale, onAsk }: { slug: ServiceLandingSlug; locale: LandingLocale; onAsk?: (label: string) => void }) {
  const d = landingDoc(slug, locale)
  const showcase = SHOWCASE[slug]?.[locale]
  // Who the service is for opens the FAQ (Simeon 29.12.2026: one row instead of a section of its own).
  const faq = useMemo<[string, string][]>(() => showcase ? [[showcase.audienceH2, showcase.audience.map(([who, why]) => `${who}: ${why}`).join('\n')], ...d.faq] : d.faq, [showcase, d])
  // The lazy chunk can arrive after PublicSite's scroll-to-top on a client-side visit; start every
  // service page at its top once it is actually mounted (unless the URL targets an anchor).
  useEffect(() => { if (!window.location.hash) window.scrollTo(0, 0) }, [slug])

  // Head writes moved here from LegalPage (2026-11-22): title, description, og/twitter, plus the
  // BreadcrumbList, the FAQPage built from the visible Q&A below, and the Service node.
  useEffect(() => {
    document.title = d.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', d.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', d.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', d.description)
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', d.title)
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', d.description)
    upsertJsonLd('ld-breadcrumb', breadcrumbJsonLd(d.label, localePath(locale, `/${slug}`)))
    upsertJsonLd('ld-faqpage', faqPageJsonLd(faq.map(([q, a]) => [q, faqPlain(a)] as const)))
    upsertJsonLd('ld-landing-service', landingServiceJsonLd(slug, d.label, d.description, locale))
  }, [slug, locale, d, faq])
  const fill = (s: string) => s.replace('{apps}', String(auditStats.appsAudited)).replace('{critical}', String(auditStats.criticalFindings))
  const de = locale === 'de'
    const Icon = ICONS[slug]
  // Consecutive text-only sections share one editorial band (heading left, text right) instead of
  // stacking as centred paragraphs; the Graz section joins the band that ends the page body.
  const graz = {
    h2: de ? 'Ihr eingebettetes Security-Engineering-Team aus Graz' : 'Your embedded security engineering team, from Graz',
    p: [de
      ? 'Wir arbeiten in Graz, Österreich, auf unserem eigenen Server: Die komplette Pipeline läuft dort, vom ersten Scan bis zum Bericht. The Squad arbeitet in Ihrem Entwicklungszyklus mit. Agenten testen laufend, und die Behebung kommt von unseren Ingenieuren als Änderung an Ihrem Code, wo möglich als Patch zum direkten Einspielen. So arbeitet ein eingebettetes Security-Engineering-Team. Wir arbeiten für Kleinst-, Klein- und Mittelunternehmen, wachsende Firmen und Konzerne aus allen Branchen, und unsere Pläne skalieren mit Ihrem Unternehmen.'
      : 'We work from Graz, Austria, on our own server: the whole pipeline runs there, from the first scan to the report. The Squad works inside your delivery cycle. Agents test continuously, and the fix arrives from our engineers as a change to your code, where possible as a ready-to-apply patch. That is how an embedded security engineering team works. We work for micro, small and medium-sized enterprises, growing companies and large enterprises across every industry, and our plans scale with your business.'],
  }
  const blocks: Block[] = []
  for (const sec of [...d.sections, graz]) {
    const ul = (sec as { ul?: readonly string[] }).ul
    if (ul) { blocks.push({ kind: 'cards', h2: sec.h2, p: sec.p, ul }); continue }
    const last = blocks[blocks.length - 1]
    if (last?.kind === 'text') last.rows.push({ h2: sec.h2, p: sec.p })
    else blocks.push({ kind: 'text', rows: [{ h2: sec.h2, p: sec.p }] })
  }
  const toCheck = (e: React.MouseEvent) => { e.preventDefault(); document.getElementById('domain-check')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

  return <div className="data-solutions rfi-landing"><div className="data-wrap">
    {showcase ? <><ShowcaseTop doc={showcase} locale={locale} slug={slug} onTalk={onAsk ? topic => onAsk(topic ? `${d.label}: ${topic}` : d.label) : undefined} /></> : <>
    <header className="data-hero">
      <Reveal><div className="data-icon rfi-ri-box"><Icon size={30} stroke={1.6} /></div></Reveal>
      <div className="svc-title-row"><Reveal><h1>{d.h1}</h1></Reveal></div>
      <Reveal delay={1}><p className="data-lede">{d.lead}</p></Reveal>
      <Reveal delay={2}><div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
        <a href={DEMO_START_URL} onClick={addDemoFrom} style={SECONDARY}>{de ? 'Hier ausprobieren' : 'Put it to the test'}</a>
        <a href="#domain-check" onClick={toCheck} className="data-cta" style={{ textDecoration: 'none', display: 'inline-block' }}>{de ? 'Quick Check starten' : 'Start the Quick Check'} <span aria-hidden="true">→</span></a>
        <BackToArea slug={slug} locale={locale} />
      </div></Reveal>
    </header>

    {blocks.map((b, bi) => b.kind === 'cards'
      ? <section key={b.h2} className="data-section">
          <Reveal><div className="data-section-head"><h2>{b.h2}</h2>{b.p.map((para, i) => <p key={i}>{para}</p>)}</div></Reveal>
          <div className="rfi-landing-cards" style={gridVars(b.ul.length)}>
            {b.ul.map((li, i) => { const Li = CARD_ICONS[i % CARD_ICONS.length]; return <Reveal key={li} delay={(i % 3) + 1}>
              <article className="rfi-glass-flat rfi-glass-solid rfi-hover-card"><div className="data-icon data-icon--row rfi-ri-box"><Li size={24} stroke={1.6} /></div><p>{li}</p></article>
            </Reveal> })}
          </div>
        </section>
      : <section key={'t' + bi} className="data-section">
          <div className="rfi-landing-band rfi-glass-flat rfi-glass-solid">
            {b.rows.map(r => <Reveal key={r.h2}><div className="rfi-landing-row">
              <h2>{r.h2}</h2>
              <div>{r.p.map((para, i) => <p key={i}>{para}</p>)}</div>
            </div></Reveal>)}
          </div>
        </section>)}

    </>}

    {/* Showcase pages (Simeon 2026-11-22): no evidence cards and no Quick Check form, the page ends with FAQ and more services. */}
    {!showcase && <>
    <section className="data-section">
      <Reveal><div className="data-section-head"><h2>{d.evidenceH2}</h2><p>{fill(d.evidenceIntro)}</p></div></Reveal>
      <div className="data-agent-grid rfi-landing-cards rfi-landing-cards--tall" style={gridVars(d.evidence.length)}>
        {d.evidence.map((e, i) => <Reveal key={e.slug} delay={(i % 3) + 1}>
          <article className="rfi-glass-flat rfi-glass-solid rfi-hover-card">
            <div className="data-icon data-icon--row rfi-ri-box"><IconBook size={26} stroke={1.6} /></div>
            <div><h3><a href={`/evidence/${e.slug}/`} style={A} className="rfi-inline-link">{e.label}</a></h3><p>{e.note}</p></div>
          </article>
        </Reveal>)}
      </div>
      <Reveal><p style={{ textAlign: 'center', marginTop: 28 }}>
        {de ? 'Alle weiteren Untersuchungen stehen im ' : 'Every other investigation is in the '}
        <a href={localePath(locale, '/evidence/')} style={A} className="rfi-inline-link">{de ? 'vollständigen Evidence-Ledger' : 'full evidence ledger'}</a>.
      </p></Reveal>
    </section>

    <section className="data-section">
      <div className="rfi-landing-start">
        <Reveal><div className="rfi-landing-start-copy">
          <h2>{d.startH2}</h2>
          {d.startText.map((para, i) => <p key={i}>{para}</p>)}
          <p>
            {de ? 'Pläne und Preise stehen unter ' : 'Plans and prices are on '}
            <a href={localePath(locale, '/access/')} style={A} className="rfi-inline-link">Access</a>
            {de ? ', die Agenten hinter jeder Prüfung unter ' : ', the agents behind every review on '}
            <a href={localePath(locale, '/squad/')} style={A} className="rfi-inline-link">The Squad</a>
            {de ? ' und die Rahmenwerke, an denen wir messen, unter ' : ' and the frameworks we measure against on '}
            <a href={localePath(locale, '/standards/')} style={A} className="rfi-inline-link">Standards</a>.
          </p>
        </div></Reveal>
        {/* id="domain-check": target of the hero button and of the compact topic modal (same anchor the homepage uses). */}
        <div id="domain-check" className="rfi-landing-start-form">
          <InitialReviewFlow variant="embedded" />
        </div>
      </div>
    </section>

    </>}

    <section className="data-section">
      <Reveal><div className="data-section-head"><h2>{d.faqH2}</h2></div></Reveal>
      {/* Simeon 2026-11-22: the FAQ is an accordion list, followed by a "still have questions" card that opens the
          enquiry pop-up (one more lead point per service page). The answers stay in the DOM for search engines. */}
      <div className="svc-faq">
        {faq.map(([q, a], i) => <Reveal key={q} delay={(i % 2) + 1}>
          <FaqItem q={q} a={a} id={`faq-${i}`} />
        </Reveal>)}
      </div>
      <Reveal><div className="svc-ask rfi-glass-flat rfi-glass-solid">
        <div className="data-icon rfi-ri-box"><IconMessageQuestion size={26} stroke={1.6} /></div>
        <div className="svc-ask-copy">
          <h3>{de ? 'Noch Fragen?' : 'Still have questions?'}</h3>
          <p>{de ? 'Schreiben Sie uns kurz, worum es geht. ' : 'Tell us briefly what it is about. '}
            <a href={localePath(locale, '/faq/')} style={A}>{de ? 'Weitere Antworten stehen in den FAQ' : 'More answers are in the FAQ'}</a>.</p>
        </div>
        {onAsk
          ? <button type="button" className="data-cta svc-ask-btn" onClick={() => onAsk(d.label)}>{de ? 'Frage stellen' : 'Ask a question'}</button>
          : <a className="data-cta svc-ask-btn" href={localePath(locale, '/#contact')}>{de ? 'Frage stellen' : 'Ask a question'}</a>}
      </div></Reveal>
    </section>

    {/* Simeon 29.11.2026: die Service-Seite endet mit "Still have questions?"; das Raster aller Leistungen fiel weg (Footer listet sie). */}
  </div></div>
}

export function LandingBody({ slug, locale, onAsk }: { slug: LandingSlug; locale: LandingLocale; onAsk?: (label: string) => void }) {
  if (slug === 'compare' || slug === 'onboarding') return <BuyerGuideBody slug={slug} locale={locale} onAsk={onAsk} />
  return <ServiceLandingBody slug={slug} locale={locale} onAsk={onAsk} />
}

// Services hub area pages (Simeon 23.11.2026): six FAQ rows per area, written for the area (components/areaFaq.ts):
// buyer search questions, sharp comparisons and effort, each answer linking to its service page.
export function AreaFaq({ area, locale }: { area: AreaFaqId; locale: LandingLocale }) {
  return <div className="svc-faq">
    {AREA_FAQ[area][locale].map(([q, a], i) => <FaqItem key={q} q={q} a={locale === 'de' ? a.replace(/\]\(\/(?!de\/)/g, '](/de/') : a} id={`area-faq-${i}`} />)}
  </div>
}
