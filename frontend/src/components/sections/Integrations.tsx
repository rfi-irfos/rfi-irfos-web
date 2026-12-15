// "Integrates with" band under the hero: logos and names of the platforms the RFI-IRFOS ecosystem integrates with.
// Catalog entries come from app/api/v1/integrations; MCP clients/agents connect through our shared server.
// the others appear as plain text names until their owners' brand files are cleared (Simeon 29.11.: the band had fallen
// behind the connector catalog; it is now built from src/content/integrationCatalog.json, synced from rfi-soc lib/connector-catalog.ts by
// scripts/sync-integrations.mjs: every live or GRC-export entry is in it. Brand check: ~/scratch/integration-logos/check.md, 29.11.). Marks are recoloured to the text colour; brands whose
// guidelines forbid recolouring (AWS, Azure, Google Cloud) appear as plain text names (Simeon 18.11.).
import { useEffect, useRef } from 'react'
import { useLocale } from '../../hooks/useLocale'
import { BRANDS } from './integrationBrandPaths'
import catalog from '../../content/integrationCatalog.json'

type Item = { key: string; name: string; details: string[]; textOnly?: boolean; showName?: boolean; wordmark?: boolean; img?: [string, number] }
type ExtraItem = Omit<Item, 'details'> & { details?: string[] }

// Catalog id -> band key and display name, where they differ from the catalog row. Everything else in the catalog
// appears under its catalog name as a plain text name, so a connector added in rfi-soc shows up here after the next sync.
const BAND: Record<string, [key: string, name: string]> = {
  aws: ['aws', 'AWS'], gcp: ['gcp', 'Google Cloud'], kubernetes: ['k8s', 'Kubernetes'], n8n: ['n8n', 'n8n'],
  okta: ['okta', 'Okta'], jumpcloud: ['jumpcloud', 'JumpCloud'], microsoft_entra: ['entra', 'Entra ID'],
  google_workspace: ['googleworkspace', 'Google Workspace'], microsoft_secure_score: ['m365', 'Microsoft 365'],
  jira_cloud: ['jira', 'Jira'], azure_devops: ['azuredevops', 'Azure DevOps'], microsoft_intune: ['intune', 'Intune'],
  jamf: ['jamf', 'Jamf'], dependencytrack: ['dependencytrack', 'Dependency-Track'], greenbone: ['greenbone', 'Greenbone'],
  nuclei: ['nuclei', 'Nuclei'], opensearch: ['opensearch', 'OpenSearch'], openai: ['openai', 'OpenAI'], anthropic: ['anthropic', 'Anthropic'],
  xai: ['xai', 'xAI'], nvidia_nim: ['nvidianim', 'NVIDIA NIM'],
}
// The strip represents vendor integrations, not every module name. Keep a single mark per vendor and
// keep the exact connector names in the native title/accessible label.
const GROUPS: Record<string, [key: string, name: string]> = {
  bitdefender_gravityzone: ['bitdefender', 'Bitdefender'],
  bitdefender_gravityzone_response: ['bitdefender', 'Bitdefender'],
  carbon_black_cloud: ['carbonblack', 'Carbon Black'],
  carbon_black_cloud_response: ['carbonblack', 'Carbon Black'],
  cisco_secure_endpoint: ['cisco', 'Cisco'],
  cisco_secure_endpoint_response: ['cisco', 'Cisco'],
  crowdstrike: ['crowdstrike', 'CrowdStrike'],
  crowdstrike_response: ['crowdstrike', 'CrowdStrike'],
  elastic_security: ['elastic', 'Elastic'],
  elastic_security_response: ['elastic', 'Elastic'],
  eset_protect: ['eset', 'ESET'],
  eset_protect_response: ['eset', 'ESET'],
  claroty_xdome: ['claroty', 'Claroty'],
  huntress: ['huntress', 'Huntress'],
  huntress_response: ['huntress', 'Huntress'],
  microsoft_defender_xdr: ['defender', 'Microsoft Defender'],
  microsoft_defender_response: ['defender', 'Microsoft Defender'],
  paloalto_cortex_xdr: ['paloalto', 'Palo Alto'],
  paloalto_cortex_xdr_response: ['paloalto', 'Palo Alto'],
  sentinelone: ['sentinelone', 'SentinelOne'],
  sentinelone_response: ['sentinelone', 'SentinelOne'],
  servicenow: ['servicenow', 'ServiceNow'],
  servicenow_ticketing: ['servicenow', 'ServiceNow'],
  sophos_central: ['sophos', 'Sophos'],
  sophos_response: ['sophos', 'Sophos'],
  trend_micro_vision_one: ['trendmicro', 'Trend Micro'],
  trend_micro_vision_one_response: ['trendmicro', 'Trend Micro'],
  withsecure_elements: ['withsecure', 'WithSecure'],
  withsecure_elements_response: ['withsecure', 'WithSecure'],
  fortiedr: ['fortinet', 'Fortinet'],
  fortisiem: ['fortinet', 'Fortinet'],
  trellix_edr: ['trellix', 'Trellix'],
  trellix_edr_response: ['trellix', 'Trellix'],
  github: ['github', 'GitHub'],
  github_issues: ['github', 'GitHub'],
  gitlab: ['gitlab', 'GitLab'],
  gitlab_issues: ['gitlab', 'GitLab'],
  jira_cloud: ['jira', 'Jira'],
  jira_issues: ['jira', 'Jira'],
  jira_service_management: ['jira', 'Jira'],
  pagerduty: ['pagerduty', 'PagerDuty'],
  pagerduty_incidents: ['pagerduty', 'PagerDuty'],
  thehive: ['thehive', 'TheHive'],
  thehive_cases: ['thehive', 'TheHive'],
}
const SHORT_NAME: Record<string, string> = {
  anthropic: 'Anthropic', armis: 'Armis', aws: 'AWS', azure: 'Azure',
  dependencytrack: 'Dependency-Track', exabeam: 'Exabeam', forescout: 'Forescout',
  google_secops: 'Google SecOps', google_workspace: 'Google Workspace',
  microsoft_entra: 'Entra ID', microsoft_intune: 'Intune', microsoft_secure_score: 'Microsoft 365',
  nvidia_nim: 'NVIDIA NIM', nuclei: 'Nuclei', opensearch: 'OpenSearch',
  paloalto_cortex_xdr: 'Palo Alto', projectdiscovery_nuclei: 'Nuclei',
  sumologic_cloud_siem: 'Sumo Logic', tenable: 'Tenable',
  aikido: 'Aikido', logrhythm_siem: 'LogRhythm', iru: 'Iru', splunk: 'Splunk', qualys: 'Qualys', rapid7: 'Rapid7',
  graylog_siem: 'Graylog', devo_siem: 'Devo', ibm_qradar: 'QRadar', forescout_eyeinspect: 'Forescout',
  nozomi_networks: 'Nozomi', zap: 'ZAP',
}
// Catalog rows that name no product (generic ways in): not shown as a brand.
const NOT_A_BRAND = new Set(['custom_webhook', 'private_connector'])
// PNG marks (Suricata, CrowdSec) and the brands whose owners' rules or licence keep them as plain names even though a path exists.
const IMG: Record<string, [string, number]> = {
  suricata: ['/brands/suricata.png', 468], crowdsec: ['/brands/crowdsec.png', 396], crowdstrike: ['/brands/crowdstrike.svg', 144],
  hermes: ['/brands/hermes.svg', 32], openclaw: ['/brands/openclaw.svg?v=2', 64],
  bitdefender: ['/brands/bitdefender.svg', 64], cisco: ['/brands/cisco.svg?v=2', 118], elastic: ['/brands/elastic.svg', 64],
  cloudflare: ['/brands/cloudflare.svg', 64], fortinet: ['/brands/fortinet.svg', 64], jira: ['/brands/jira.svg', 64],
  okta: ['/brands/okta.svg', 64], paloalto: ['/brands/paloalto.svg', 64], trendmicro: ['/brands/trendmicro.svg', 64],
}
// Logos, die nicht ins Quadrat der Mono-Marken passen: eigene Höhe je Marke (CSS), Breite folgt dem Seitenverhältnis.
const IMG_CLASS: Record<string, string> = { crowdstrike: 'rfi-int-crowdstrike', cisco: 'rfi-int-cisco', hermes: 'rfi-int-hermes', openclaw: 'rfi-int-openclaw' }
const SHOW_NAME = new Set(['crowdstrike', 'bitdefender', 'elastic', 'cloudflare', 'fortinet', 'jira', 'okta', 'paloalto', 'trendmicro', 'hermes', 'openclaw', 'cursor', 'opencode', 'metaai', 'claude-code', 'codex', 'asana', 'auth0', 'graylog_siem', 'linear', 'personio', 'qualys', 'slack', 'snyk', 'trello', 'vscode', 'xai', 'zap', 'gcp', 'zendesk', 'aikido', 'azuredevops', 'sentinelone', 'tenable', 'defender', 'entra', 'intune', 'm365', 'microsoft_sentinel'])
const WORDMARK = new Set(['carbonblack', 'eset', 'claroty'])
const MONO_LOGO = new Set(['bitdefender', 'elastic', 'cloudflare', 'fortinet', 'jira', 'okta', 'paloalto', 'trendmicro'])
const CLIENT_BRANDS: Record<string, { vb: string; body: string; w: number }> = {
  // Claude Code zeigt sein eigenes Terminal-Maskottchen (Pixeltier) statt der Anthropic-Wortmarke; Zuschnitt auf die belegte Fläche (y 5 bis 20).
  'claude-code': { vb: '0 5 24 15', w: 1.6, body: '<path fill="currentColor" fill-rule="evenodd" d="M20.998 10.949H24v3.102h-3v3.028h-1.487V20H18v-2.921h-1.487V20H15v-2.921H9V20H7.488v-2.921H6V20H4.487v-2.921H3V14.05H0V10.95h3V5h17.998v5.949zM6 10.949h1.488V8.102H6v2.847zm10.51 0H18V8.102h-1.49v2.847z"/>' },
  codex: BRANDS.openai,
  cursor: { vb: '0 0 24 24', w: 1, body: '<path d="M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23"/>' },
  opencode: { vb: '0 0 24 24', w: 1, body: '<path d="M22 24H2V0h20zM17 4.8H7v14.4h10z"/>' },
  metaai: { vb: '0 0 24 24', w: 1, body: '<path d="M10.73.032c-1.333 0-2.032 1.016-2.032 2.285 0 2.223 2.127 4.953 4.318 4.953 1.301 0 2-.953 2-2.254 0-2.254-2.095-4.984-4.286-4.984m8.413 2.984c-1.968 0-3.397 2.73-3.397 4.825 0 1.556.794 3.016 2.254 3.016 2 0 3.365-2.762 3.365-4.794 0-1.523-.762-3.047-2.222-3.047M4.857 4.159c-1.968 0-3.778 1.016-3.778 2.54 0 1.65 2.16 2.793 4.254 2.793 1.873 0 3.778-.92 3.778-2.508 0-1.682-2.159-2.825-4.254-2.825m-.222 6.476C2.413 10.635 0 13.175 0 15.397c0 1.301.825 2.159 2.095 2.159 2.19 0 4.603-2.508 4.603-4.794 0-1.27-.761-2.127-2.063-2.127m16.667.698c-2.223 0-5.016 1.62-5.016 3.651 0 1.238 1.047 2.19 2.698 2.19 2.159 0 5.016-1.587 5.016-3.682 0-1.302-1.08-2.159-2.698-2.159M7.619 16c-1.524 0-2.38 1.746-2.38 3.429 0 2.063 1.269 4.54 3.047 4.54 1.524 0 2.38-1.81 2.38-3.461C10.667 18.57 9.46 16 7.62 16m6.571 1.016c-1.333 0-2.476.667-2.476 2.032 0 2.095 2.667 4.063 4.92 4.063 1.366 0 2.54-.73 2.54-2.063 0-2.032-2.698-4.032-4.984-4.032"/>' },
}
// Additional ecosystem integrations that use RFI-IRFOS's MCP server.
const EXTRA: ExtraItem[] = [
  { key: 'mcp', name: 'MCP' },
  { key: 'claude-code', name: 'Claude Code' },
  { key: 'codex', name: 'Codex' },
  { key: 'cursor', name: 'Cursor' },
  { key: 'vscode', name: 'VS Code' },
  { key: 'hermes', name: 'Hermes Agent', details: ['Hermes Agent', 'Nous Research'] },
  { key: 'opencode', name: 'OpenCode' },
  { key: 'openclaw', name: 'OpenClaw' },
  { key: 'metaai', name: 'Muse' },
  { key: 'crowdstrike', name: 'CrowdStrike', showName: true },
]

function buildBand(): Item[] {
  const entries = catalog.entries.filter(e => !NOT_A_BRAND.has(e.id))
  const grouped = new Map<string, Item>()
  for (const e of entries) {
    const [key, name] = GROUPS[e.id] ?? BAND[e.id] ?? [e.id, SHORT_NAME[e.id] ?? e.name]
    const current = grouped.get(key)
    if (current) { current.details.push(e.name); continue }
    grouped.set(key, {
      key, name, details: [e.name], img: IMG[key], wordmark: WORDMARK.has(key),
      textOnly: !(BRANDS[key] || CLIENT_BRANDS[key] || IMG[key]), showName: SHOW_NAME.has(key),
    })
  }
  const present = new Set(grouped.keys())
  const all: Item[] = [...grouped.values(), ...EXTRA.filter(extra => !present.has(extra.key)).map(extra => ({ ...extra, details: extra.details ?? [extra.name], img: extra.img ?? IMG[extra.key], showName: extra.showName ?? SHOW_NAME.has(extra.key) }))]
  // Shuffle each lane with a fixed seed, then weave marks and plain names so the strip feels mixed
  // instead of reading like the connector catalog. The order stays stable between builds.
  const marks = all.filter(i => !i.textOnly), names = all.filter(i => i.textOnly)
  const shuffle = (items: Item[]) => {
    const out = [...items]
    let seed = 0x51f15e
    for (let i = out.length - 1; i > 0; i--) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5
      const j = (seed >>> 0) % (i + 1)
      const item = out[i]
      out[i] = out[j]
      out[j] = item
    }
    return out
  }
  const mixedMarks = shuffle(marks), mixedNames = shuffle(names)
  const out: Item[] = []
  let m = 0, n = 0
  while (m < mixedMarks.length || n < mixedNames.length) {
    const takeMark = n >= mixedNames.length || (m < mixedMarks.length && m * mixedNames.length <= n * mixedMarks.length)
    out.push(takeMark ? mixedMarks[m++] : mixedNames[n++])
  }
  return out
}
const LOGOS = buildBand()

// Mark sizes, normalised by eye against the plain-text names (cap height about 13px) so no logo reads bigger or smaller than
// its neighbours (Simeon 15.12.2026). Three kinds: a symbol with its name beside it (H), a mark that carries its own
// lettering next to a symbol (own height per brand), and pure lettering that fills its whole box, which needs far less
// height than the others because every letter is as tall as the box (height by length: the longer, the smaller).
const H = 22
const WORDMARK_H_DEFAULT = 22
const WORDMARK_H: Record<string, number> = { gitlab: 21, openai: 24, codex: 24, opensearch: 22, pinecone: 23, thehive: 25 }
const PURE_LETTERS = new Set(['vanta', 'splunk', 'eset', 'bamboohr', 'jumpcloud', 'servicenow', 'sophos', 'trellix', 'wazuh', 'onelogin',
  'logrhythm_siem', 'sumologic_cloud_siem', 'darktrace', 'withsecure', 'wiz', 'hibob', 'googleworkspace'])
const lettersH = (w: number) => (w >= 6 ? 14 : w >= 4.5 ? 15 : 17)
// Lower-case lettering leaves the top of its box empty (no capitals), so it reads smaller at the same height and gets a bonus.
const LOWER_CASE = new Set(['splunk', 'bamboohr', 'jumpcloud', 'servicenow', 'onelogin', 'logrhythm_siem', 'sumologic_cloud_siem', 'hibob', 'googleworkspace', 'wazuh', 'wiz'])
const PNG_H: Record<string, number> = { suricata: 14, crowdsec: 15 }
const FIXED_H: Record<string, number> = { logrhythm_siem: 21, googleworkspace: 19, bamboohr: 19 }
const markHeight = (key: string, w: number) => {
  if (FIXED_H[key]) return FIXED_H[key]
  if (w <= 1.3) return H
  const lower = LOWER_CASE.has(key) ? 3 : 0
  if (w > 7) return 15 + (lower ? 2 : 0)
  return PURE_LETTERS.has(key) ? lettersH(w) + lower : (WORDMARK_H[key] ?? WORDMARK_H_DEFAULT)
}
const CSS = `
.rfi-int { padding: 30px 0 0; margin-bottom: -14px; overflow: hidden; position: relative; background: transparent; }
.rfi-int-track { display: flex; width: max-content; align-items: center; animation: rfi-int-left calc(var(--n) * 7.1s) linear infinite; /* 7,1 s je Eintrag: 376 s bei 53, früher 220 s bei 31 */
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.rfi-int-wrap { -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.rfi-int-track { -webkit-mask-image: none; }
.rfi-int-logo { flex: none; margin: 0 48px; color: var(--text); display: flex; align-items: center; gap: 9px; pointer-events: none; user-select: none; }
.rfi-int-logo span { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 19px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; }
.rfi-int-logo span.rfi-int-wordmark { font-weight: 900; letter-spacing: .015em; }
.rfi-int-logo img { display: block; width: auto; }
.rfi-int-logo img.rfi-int-mono { width: 24px; height: 24px; }
.rfi-int-logo img.rfi-int-crowdstrike { height: 28px; }
.rfi-int-logo img.rfi-int-cisco { height: 32px; }
.rfi-int-logo img.rfi-int-hermes { height: 36px; filter: brightness(0) invert(1); }
/* Hermes liegt in Farbe vor (Flügel in Blau und Hellgrau), im dunklen Theme wird er wie alle Marken einfarbig weiß.
   Die übrigen Bild-Logos sind reinweiße Dateien und stünden im hellen Theme weiß auf weiß: dort alle schwarz (OpenClaw siehe unten). */
[data-theme="light"] .rfi-int-logo img:not(.rfi-int-openclaw) { filter: brightness(0); }
/* OpenClaw ist selbst weiß gezeichnet (dunkle Augen); im hellen Theme invertiert: schwarzer Hummer, helle Augen. */
[data-theme="light"] .rfi-int-logo img.rfi-int-openclaw { filter: invert(1); }
.rfi-int-logo img.rfi-int-openclaw { height: 26px; }
.rfi-int-logo svg { fill: currentColor; }
/* Simeon 28.11.: quieter grey, sits in the hero just above the strip (desktop); phones keep the line under the strip. */
.rfi-int:not([data-fill]) { overflow: visible; z-index: 2; }
.rfi-int:not([data-fill]) .rfi-int-wrap { overflow: hidden; }
.rfi-int:not([data-fill]) .rfi-int-line { position: absolute; left: 0; right: 0; bottom: 100%; margin: 0 24px 3px; }
.rfi-int-line { text-align: center; margin: 8px 24px 0; font-size: var(--fs-small); font-weight: 600; color: #8a909b; opacity: 1; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
@media (max-width: 760px) {
  .rfi-int { padding-top: 22px; }
  .rfi-int-logo { margin: 0 24px; gap: 7px; }
  .rfi-int-logo svg { height: 20px; width: auto; }
  .rfi-int-logo svg.rfi-int-wide { height: 11px; }
  .rfi-int-logo span { font-size: 15px; }
  .rfi-int-logo img.rfi-int-crowdstrike { height: 23px; }
  .rfi-int-logo img.rfi-int-cisco { height: 27px; }
  .rfi-int-logo img.rfi-int-hermes { height: 30px; }
  .rfi-int-logo img.rfi-int-openclaw { height: 22px; }
  .rfi-int-logo img.rfi-int-mono { width: 21px; height: 21px; }
}
/* Desktop-Browser (Simeon 21.11. abends): Logos größer und mittig in den 80px, die der Hero unten frei lässt (Hero.tsx). */
@media (min-width: 761px) {
  .rfi-int { padding-top: 22px; }
  .rfi-int-wrap { zoom: 1.2; }
  /* zoom macht die Spur 1,2-mal breiter: Dauer mitwachsen lassen, damit das Tempo bleibt (7,1 s x 1,2). */
  .rfi-int-track { animation-duration: calc(var(--n) * 8.52s); }
}
@keyframes rfi-int-left { to { transform: translateX(-33.3333%); } }
/* Installierte App (PWA): schneller als im Browser (Simeon 18.11.). */
@media (display-mode: standalone), (display-mode: fullscreen) { .rfi-int-track { animation-duration: calc(var(--n) * 3.87s); } }
/* PWA mit Tab-Leiste (Simeon 21.11.): Das Band füllt den ersten Bildschirm bis ganz unten, die Logos sitzen
   mittig zwischen Hero und Tab-Leiste, hinter der halbdurchsichtigen Leiste liegt nur Hintergrund. Die Höhen
   setzt useFillToTabBar als --int-fill und --int-bar. */
.rfi-int[data-fill] { min-height: var(--int-fill); padding: 0; margin-bottom: 0; background: var(--bg);
  display: flex; flex-direction: column; box-sizing: border-box; }
/* Simeon 21.11. abends: Logos größer direkt über der Tab-Leiste (zoom statt transform, damit Schrift und SVG scharf
   neu gesetzt werden). Die Zeile „Integriert mit“ füllt genau den Platz hinter der Leiste: beim Start unsichtbar,
   damit nichts durch die halbdurchsichtige Leiste scheint, beim Scrollen blendet sie ein und es bleibt kein leerer Block. */
.rfi-int[data-fill] .rfi-int-wrap { flex: 1; display: flex; align-items: center; }
.rfi-int[data-fill] .rfi-int-line { height: var(--int-bar); margin: 0 24px; display: flex; align-items: center; justify-content: center;
  opacity: 0; transition: opacity .35s ease; }
.rfi-int[data-fill][data-scrolled] .rfi-int-line { opacity: .8; }
.rfi-int[data-fill] .rfi-int-wrap { zoom: 1.3; }
.rfi-int[data-fill] .rfi-int-track { animation-duration: calc(var(--n) * 5.03s); } /* 3,87 s x 1,3, gleiches Tempo wie vorher */
@media (prefers-reduced-motion: reduce) {
  .rfi-int-wrap { -webkit-mask-image: none; mask-image: none; }
  .rfi-int-track { animation: none; width: auto; flex-wrap: wrap; justify-content: center; row-gap: 22px; }
  .rfi-int-track [data-dup] { display: none; }
}
`

// In der installierten App und im Handy-Browser, sobald die Tab-Leiste da ist: misst den Abstand
// vom Bandanfang bis zum unteren Bildschirmrand und den Platz, den die Leiste belegt, bei jeder Größenänderung
// von Fenster oder Hero neu. Auf dem Desktop fehlt die Leiste, dort bleibt das Band unverändert.
function useFillToTabBar() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    const pwa = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)')
    if (!el) return
    let raf = 0
    let lastW = 0
    const measure = (e?: Event) => {
      if (e?.type === 'resize' && !pwa.matches && el.hasAttribute('data-fill') && window.innerWidth === lastW) return
      lastW = window.innerWidth
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const bar = document.querySelector<HTMLElement>('.rfi-tabbar')
        // Phone browser too (Zabih 22.11.: home-screen shortcut opens a Chrome tab). There the address bar changes the
        // height while scrolling, so the fill is measured once per width and ignores those height-only resizes.
        if (!bar || bar.getClientRects().length === 0) {
          el.removeAttribute('data-fill'); return
        }
        const top = el.getBoundingClientRect().top + window.scrollY
        const vh = window.innerHeight
        const barSpace = vh - bar.getBoundingClientRect().top
        if (top >= vh - barSpace) { el.removeAttribute('data-fill'); return }
        // html { zoom: 0.9 } (index.css): Messwerte sind Bildschirmpixel, CSS-Längen gelten vor dem Zoom.
        const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1
        el.style.setProperty('--int-fill', `${Math.ceil((vh - top) / z)}px`)
        el.style.setProperty('--int-bar', `${Math.round(barSpace / z)}px`)
        el.setAttribute('data-fill', '')
      })
    }
    measure()
    // Zeile „Integriert mit“ erst nach dem ersten Scrollen zeigen (siehe CSS data-scrolled).
    const onScroll = () => el.toggleAttribute('data-scrolled', window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    // Oberhalb ändert sich die Höhe noch nach dem ersten Bild (Schriften, Hero-Einflug): Seite beobachten,
    // dazu nach load und einmal verzögert. Gleiche Werte setzen ändert nichts, daher keine Schleife.
    const ro = new ResizeObserver(() => measure())
    ro.observe(document.body)
    if (el.previousElementSibling) ro.observe(el.previousElementSibling)
    const late = window.setTimeout(() => measure(), 1500)
    window.addEventListener('load', measure)
    window.addEventListener('resize', measure)
    pwa.addEventListener('change', measure)
    return () => {
      cancelAnimationFrame(raf); clearTimeout(late); ro.disconnect()
      window.removeEventListener('scroll', onScroll); window.removeEventListener('load', measure); window.removeEventListener('resize', measure); pwa.removeEventListener('change', measure)
    }
  }, [])
  return ref
}

export function IntegrationsSection() {
  const { locale } = useLocale()
  const line = locale === 'de' ? 'Integriert mit' : 'Integrates with'
  const ref = useFillToTabBar()
  return (
    <section ref={ref} className="rfi-int" aria-label={line}>
      <style>{CSS}</style>
      <div className="rfi-int-wrap">
        <div className="rfi-int-track" style={{ '--n': LOGOS.length } as React.CSSProperties}>
          {[0, 1, 2].flatMap(copy => LOGOS.map(({ key, name, details, textOnly, showName, wordmark, img }) => {
            const b = BRANDS[key] ?? CLIENT_BRANDS[key]
            const wide = !!b && b.w > 7
            const sh = b ? markHeight(key, b.w) : H
            const ih = PNG_H[key] ?? (img && img[1] > 420 ? 17 : 19)
            const mark = img ? (
              <img src={img[0]} alt={showName ? '' : name} height={ih} width={Math.round(ih * img[1] / 64)} className={`rfi-int-img${IMG_CLASS[key] ? ` ${IMG_CLASS[key]}` : ''}${MONO_LOGO.has(key) ? ' rfi-int-mono' : ''}`} />
            ) : textOnly ? null : (
              <svg role="img" aria-label={name} viewBox={b.vb} height={sh} width={Math.round(sh * b.w)} className={wide ? 'rfi-int-wide' : undefined}
                dangerouslySetInnerHTML={{ __html: `<title>${name}</title>${b.body}` }} />
            )
            // Marks without a wordmark of their own get the name beside them.
            return (
              <div key={`${copy}-${key}`} className="rfi-int-logo" title={details.join(' · ')} aria-label={details.join(' · ')} aria-hidden={copy ? true : undefined} {...(copy ? { 'data-dup': '' } : {})}>
                {mark}
                {(textOnly || showName || (b && b.w <= 1.3)) && <span className={wordmark ? 'rfi-int-wordmark' : undefined}>{name}</span>}
              </div>
            )
          }))}
        </div>
      </div>
      <p className="rfi-int-line">{line}</p>
    </section>
  )
}
