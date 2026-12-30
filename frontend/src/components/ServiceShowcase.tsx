import { useState } from 'react'
import { ib2 } from '../lib/iconTone'
// Showcase layout for the service pages (2026-11-22). Built on the Data Solutions vocabulary on
// purpose (data-* classes from App.css): section head, numbered icon cards with their own hue, an
// action button, the five-stage pipeline with its control aside, the numbered start cards.
// House rules applied: one voice per panel, KPIs under the hero are plain labels, no eyebrows,
// body copy at full contrast (no grey for information a buyer needs).
import type { CSSProperties } from 'react'
import { Reveal, useMobile } from './sections/shared'
import { Bento, PipeFlow, ReadAlong } from './sections/PlotStages'
import type { PlotName } from '../lib/flow/plots'
import { useRails } from '../hooks/useRails'
import { localePath, type LandingLocale } from './landingPages'
import { type ShowcaseDoc } from './serviceShowcase'
import { DETAILS } from './serviceDetails'
import { ServiceCapabilityCards } from './ServiceCapabilityCards'
import { BackToArea } from './sections/ServicesHub'
import {
  IconRadar2, IconAlarm, IconCode, IconListCheck, IconUsersGroup, IconBuildingSkyscraper, IconEye, IconFilterSearch,
  IconShieldBolt, IconTools, IconFileCheck, IconMapPin, IconWorld, IconUserShield, IconLockCheck, 
  IconAdjustmentsAlt, IconBroadcast, IconApi, IconTargetArrow, IconBook, IconBug, IconCertificate, IconChartBar, IconChartDots3, IconClipboardText, IconClock, IconDevices, IconFileCertificate, IconFileCode, IconDatabaseImport, IconFileReport, IconFileSpreadsheet, IconFileText, IconFingerprint, IconGitCompare, IconHeartbeat, IconHelpCircle, IconInbox, IconKey, IconLayoutDashboard, IconListDetails, IconListSearch, IconLock, IconLockOpen, IconMail, IconMap2, IconMessages, IconNetwork, IconPackage, IconPackages, IconPencil, IconPercentage, IconRefresh, IconRobot, IconRoute, IconScale, IconSearch, IconSend, IconServer, IconSettings, IconShieldHalf, IconShieldCheck, IconShieldLock, IconSortDescending, IconStack2, IconSwords, IconTarget, IconUserCheck, IconVideo, IconWorldWww, IconZoomIn,
} from '@tabler/icons-react'
import { IconFlask, IconMessageCircle, IconPlus, IconSitemap } from '@tabler/icons-react'
import type { Icon as TablerIcon } from '@tabler/icons-react'
import { DEMO_START_URL, addDemoFrom } from '../lib/demoInstance'

const CONTROL_ICONS = [IconMapPin, IconWorld, IconUserShield, IconLockCheck]
const HUES = ['#36cdb2', '#4f8cf0', '#8f76f2', '#ee6a98', '#f0ad3c', '#f27a54']
const hue = (i: number) => { const ib = HUES[i % HUES.length]; return { '--ib': ib, '--ib2': ib2(ib), '--hue-bg': `color-mix(in srgb, ${ib} 11%, transparent)`, '--hue-border': `color-mix(in srgb, ${ib} 40%, transparent)` } as CSSProperties }
const CAP_ICONS = [IconRadar2, IconAlarm, IconCode, IconListCheck, IconUsersGroup, IconBuildingSkyscraper]
const STEP_ICONS = [IconEye, IconFilterSearch, IconShieldBolt, IconTools, IconFileCheck]
// Per-page icon sets (Simeon 2026-11-22): each tile and step gets an icon that fits its title.
const PAGE_ICONS: Record<string, [TablerIcon[], TablerIcon[]]> = {
  'ai-llm-security-testing': [[IconMessages, IconStack2, IconRobot, IconShieldBolt, IconChartBar, IconFingerprint], [IconListDetails, IconSwords, IconFileCode, IconTools, IconRefresh]],
  'security-architecture-review': [[IconSitemap, IconStack2, IconTarget, IconRefresh, IconTargetArrow, IconNetwork], [IconBook, IconRoute, IconTargetArrow, IconShieldLock, IconRefresh]],
  'threat-intelligence': [[IconAlarm, IconChartDots3, IconSwords, IconFingerprint, IconEye, IconServer], [IconInbox, IconGitCompare, IconAlarm, IconShieldCheck, IconFileReport]],
  'vendor-risk-management': [[IconSearch, IconPercentage, IconSortDescending, IconEye, IconPackages, IconClipboardText], [IconListDetails, IconSortDescending, IconSearch, IconChartBar, IconEye]],
  'penetration-testing': [[IconTargetArrow, IconRoute, IconBug, IconCode, IconDevices, IconFileReport], [IconTarget, IconRadar2, IconBug, IconTools, IconRefresh]],
  'api-security-testing': [[IconKey, IconLockOpen, IconMap2, IconApi, IconCode, IconFileReport], [IconListSearch, IconRadar2, IconSwords, IconTools, IconRefresh]],
  'cloud-security-assessment': [[IconAdjustmentsAlt, IconServer, IconWorld, IconRoute, IconCode, IconEye], [IconListDetails, IconSearch, IconRoute, IconTools, IconEye]],
  'app-security-audit': [[IconFileCode, IconKey, IconNetwork, IconPackages, IconCode, IconFileReport], [IconSend, IconFileCode, IconSearch, IconTools, IconFileCheck]],
  'gdpr-app-audit': [[IconClock, IconScale, IconWorld, IconHeartbeat, IconFileText, IconCode], [IconFileCode, IconClock, IconRoute, IconScale, IconTools]],
  'app-tracker-sdk-check': [[IconPackages, IconClock, IconNetwork, IconBroadcast, IconGitCompare, IconCode], [IconFileCode, IconListDetails, IconClock, IconScale, IconTools]],
  'ai-app-privacy-audit': [[IconPackages, IconMessages, IconLock, IconVideo, IconFingerprint, IconRobot], [IconFileCode, IconClock, IconMessages, IconScale, IconTools]],
  'nis2-software-vendors': [[IconPackages, IconKey, IconLock, IconNetwork, IconChartDots3, IconCode], [IconSettings, IconBook, IconListCheck, IconFileReport, IconTools]],
  'nis2-consulting': [[IconHelpCircle, IconClipboardText, IconListDetails, IconSortDescending, IconKey, IconFileCertificate], [IconHelpCircle, IconListDetails, IconSearch, IconFileCheck, IconTools]],
  'compliance-automation': [[IconListCheck, IconStack2, IconPercentage, IconUserCheck, IconFileSpreadsheet, IconShieldCheck], [IconSearch, IconListCheck, IconPercentage, IconUserCheck, IconSend]],
  'it-security-graz': [[IconBug, IconScale, IconRadar2, IconFileCheck, IconWorld, IconLayoutDashboard], [IconMessages, IconSearch, IconFileCheck, IconTools, IconRefresh]],
  'secure-code-review': [[IconCode, IconPackage, IconPackages, IconKey, IconRoute, IconFileCode], [IconDatabaseImport, IconSearch, IconScale, IconTools, IconRefresh]],
  'vulnerability-remediation': [[IconInbox, IconBug, IconChartBar, IconFileCode, IconRefresh, IconClock], [IconInbox, IconBug, IconScale, IconTools, IconRefresh]],
  'vanta-remediation': [[IconRadar2, IconBug, IconCode, IconRefresh, IconFileCheck, IconApi], [IconKey, IconSearch, IconTools, IconRefresh, IconSend]],
  'domain-security-test': [[IconWorldWww, IconCertificate, IconMail, IconShieldHalf, IconEye, IconFileText], [IconPencil, IconUserCheck, IconRadar2, IconFileText, IconZoomIn]],
}

// Each capability card gets the drawing that fits its icon; a page never shows the same one twice.
const ICON_PLOTS: [PlotName, TablerIcon[]][] = [
  ['radar', [IconRadar2, IconEye, IconSearch, IconBroadcast]], ['watch', [IconAlarm, IconClock, IconRefresh]], ['code', [IconCode, IconFileCode, IconApi]],
  ['check', [IconListCheck, IconClipboardText, IconFileReport, IconFileText, IconScale, IconFileCertificate, IconFileCheck, IconCertificate]],
  ['net', [IconUsersGroup, IconSitemap, IconNetwork, IconChartDots3, IconWorld, IconMap2, IconWorldWww, IconMail]], ['cube', [IconBuildingSkyscraper, IconStack2, IconServer, IconPackages, IconPackage]],
  ['neuro', [IconMessages, IconRobot]], ['fix', [IconShieldBolt, IconShieldCheck, IconShieldHalf]], ['market', [IconChartBar, IconPercentage]], ['mask', [IconFingerprint, IconKey, IconHeartbeat, IconLock, IconVideo, IconUserCheck]],
  ['contour', [IconTarget, IconSortDescending, IconHelpCircle]], ['path', [IconTargetArrow]], ['matrix', [IconAdjustmentsAlt, IconGitCompare, IconListDetails, IconFileSpreadsheet, IconLayoutDashboard, IconInbox]], ['breach', [IconSwords, IconRoute, IconBug, IconLockOpen]], ['phone', [IconDevices]],
]
// Stand-ins when two icons ask for the same drawing: neutral ones first, those with a clear statement of their own (24/7, phone) last.
const SPARE: PlotName[] = ['matrix', 'contour', 'market', 'net', 'cube', 'fix', 'zones', 'burn', 'evidence', 'fit', 'radar', 'mask', 'breach', 'path', 'code', 'check', 'neuro', 'watch', 'phone']
function plotsFor(icons: TablerIcon[], n: number): PlotName[] {
  const want = Array.from({ length: n }, (_, i) => ICON_PLOTS.find(([, list]) => list.includes(icons[i % icons.length]))?.[0]), used = new Set(want), spare = SPARE.filter(p => !used.has(p))
  return want.map((p, i) => p && want.indexOf(p) === i ? p : spare.shift() ?? 'matrix')
}

// The first three control points are the same on every page, the fourth one varies.
const controlPlot = (text: string, i: number): PlotName => i < 3 ? (['graz', 'europe', 'roles'] as const)[i] : /MCP/.test(text) ? 'gate' : /PDF/.test(text) ? 'vault' : /merge/i.test(text) ? 'merge' : 'human'

export function ShowcaseTop({ doc, locale, slug, onTalk }: { doc: ShowcaseDoc; locale: LandingLocale; slug: string; onTalk?: (topic?: string) => void }) {
  const de = locale === 'de'
  const [capIcons, stepIcons] = PAGE_ICONS[slug] ?? [CAP_ICONS, STEP_ICONS]
  const rails = useRails(useMobile(900)), [reading, setReading] = useState(false)
  // Simeon 29.12.2026: one paragraph is visible, the others open on request and stay in the page for search engines.
  const more = <>
    <div id="svc-more" className={`fx-expand svc-more${reading ? ' is-open' : ''}`} aria-hidden={!reading}><div>{doc.prose.p.slice(1).map(para => <p key={para}>{para}</p>)}</div></div>
    <div className="svc-cta-row">
      <a href={localePath(locale, '/access/')} className="data-cta">{doc.capabilitiesCta} <span aria-hidden="true">→</span></a>
      <button type="button" className="svc-more-btn" aria-expanded={reading} aria-controls="svc-more" onClick={() => setReading(r => !r)}>{reading ? (de ? 'Weniger anzeigen' : 'Show less') : (de ? 'Weiterlesen' : 'Read more')}<IconPlus size={18} stroke={2} aria-hidden /></button>
    </div>
  </>
  const details = DETAILS[slug as keyof typeof DETAILS]?.[locale]
  return <>
    <header className="data-hero svc-split" key={slug}>
      <div className="svc-title-row"><h1>{doc.h1}</h1></div>
      <p className="data-lede">{doc.lede}</p>
      <div className="svc-hero-actions">
        {/* Simeon 28.11.2026: the left hero button opens the demo instance (was "Plans and prices"). */}
        <a href={DEMO_START_URL} onClick={addDemoFrom} className="svc-secondary"><IconFlask size={18} stroke={2} aria-hidden />{de ? 'Hier ausprobieren' : 'Put it to the test'}</a>
        {/* Simeon 23.11.2026: "Talk to us" opens the enquiry pop-up for this service (was "Start the Quick Check"). */}
        {onTalk
          ? <button type="button" onClick={() => onTalk()} className="data-cta"><IconMessageCircle size={18} stroke={2} aria-hidden />{de ? 'Sprechen Sie mit uns' : 'Talk to us'}</button>
          : <a href={localePath(locale, '/#contact')} className="data-cta"><IconMessageCircle size={18} stroke={2} aria-hidden />{de ? 'Sprechen Sie mit uns' : 'Talk to us'}</a>}
        <BackToArea slug={slug} locale={locale} />
      </div>
    </header>

    <section className={rails && details ? 'plt-full' : 'data-section'}>
      {/* Simeon 2026-11-22: no visible title over the cards (same as the Data Solutions dataset grid);
          the h2 stays for screen readers so the outline still reads h1 > h2 > h3. */}
      {!(rails && details) && <h2 className="data-sr-only">{doc.capabilitiesH2}</h2>}
      {details
        ? <ServiceCapabilityCards cards={doc.capabilities} details={details} icons={capIcons} hue={hue} closeLabel={de ? 'Schließen' : 'Close'} talk={onTalk && { label: de ? 'Sprechen Sie mit uns' : 'Talk to us', open: onTalk }} deck={rails ? { title: doc.capabilitiesH2, plots: plotsFor(capIcons, doc.capabilities.length), more: de ? 'Mehr dazu' : 'Learn more', back: de ? 'Zurück' : 'Back' } : undefined} />
        : <div className="data-product-grid">{doc.capabilities.map(([title, body], i) => { const Icon = capIcons[i % capIcons.length]; return <Reveal key={title} delay={(i % 3) + 1}>
        <article className="data-product svc-card rfi-glass-flat rfi-glass-solid rfi-hover-card" style={hue(i)}><div className="data-icon rfi-ri-box"><Icon size={26} stroke={1.6} /></div><h3>{title}</h3><p>{body}</p></article>
      </Reveal> })}</div>}
    </section>

    <section className="data-section">
      {rails ? <ReadAlong title={doc.prose.h2} text={doc.prose.p.slice(0, 1)}>{more}</ReadAlong> : <div className="svc-prose">
        <Reveal><h2>{doc.prose.h2}</h2></Reveal>
        <Reveal><p>{doc.prose.p[0]}</p></Reveal>
        {more}
      </div>}
    </section>

    <section className="data-section">
      <Reveal><div className="data-section-head"><h2>{doc.pipelineH2}</h2></div></Reveal>
      {rails ? <PipeFlow steps={doc.pipeline.map(([title, text], i) => { const Icon = stepIcons[i % stepIcons.length]; return { title, text, icon: <Icon stroke={2} aria-hidden /> } })} />
      : <div className="data-pipeline">{doc.pipeline.map(([title, body], i) => { const Icon = stepIcons[i % stepIcons.length]; return <Reveal key={title} delay={(i % 3) + 1}>
        <article className="data-pipeline-module rfi-glass-flat rfi-glass-solid rfi-hover-card" data-stage={i}><div className="data-pipeline-icon rfi-ri-box"><Icon size={30} stroke={1.5} /></div><div className="data-pipeline-copy"><h3>{title}</h3><p>{body}</p></div></article>
      </Reveal> })}</div>}
      {/* Simeon 2026-11-22: the data-location box became four small tiles, one icon each, under its own heading. */}
      <Reveal><div className="data-section-head svc-control-head"><h2>{doc.controlH2}</h2></div></Reveal>
      {rails ? <Bento items={doc.control.map((text, i) => ({ text, plot: controlPlot(text, i) }))} />
      : <div className="svc-control">{doc.control.map((item, i) => { const Icon = CONTROL_ICONS[i % CONTROL_ICONS.length]; return <Reveal key={item} delay={(i % 4) + 1}>
        <div className="svc-control-tile rfi-glass-flat rfi-glass-solid" style={hue(i)}><div className="data-icon rfi-ri-box"><Icon size={24} stroke={1.6} /></div><p>{item}</p></div>
      </Reveal> })}</div>}
    </section>
  </>
}
