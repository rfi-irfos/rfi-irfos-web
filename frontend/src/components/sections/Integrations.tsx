// "Integrates with" band under the hero (Simeon 18.11.): one slow row of logos, the line below. Each mark
// is a tool the customer portal really connects (app/api/v1/integrations) and has a freely usable logo;
// the others appear as plain text names until their owners' brand files are cleared (Simeon 29.11.: the band had fallen
// behind the connector catalog; it is now built from src/content/integrationCatalog.json, synced from rfi-soc lib/connector-catalog.ts by
// scripts/sync-integrations.mjs: every live or GRC-export entry is in it. Brand check: ~/scratch/integration-logos/check.md, 29.11.). Marks are recoloured to the text colour; brands whose
// guidelines forbid recolouring (AWS, Azure, Google Cloud) appear as plain text names (Simeon 18.11.).
import { useEffect, useRef } from 'react'
import { useLocale } from '../../hooks/useLocale'
import { BRANDS } from './integrationBrandPaths'
import catalog from '../../content/integrationCatalog.json'

type Item = { key: string; name: string; textOnly?: boolean; showName?: boolean; img?: [string, number] }

// Catalog id -> band key and display name, where they differ from the catalog row. Everything else in the catalog
// appears under its catalog name as a plain text name, so a connector added in rfi-soc shows up here after the next sync.
const BAND: Record<string, [key: string, name: string]> = {
  aws: ['aws', 'AWS'], gcp: ['gcp', 'Google Cloud'], kubernetes: ['k8s', 'Kubernetes'], n8n: ['n8n', 'n8n'],
  okta: ['okta', 'Okta'], jumpcloud: ['jumpcloud', 'JumpCloud'], microsoft_entra: ['entra', 'Microsoft Entra ID'],
  google_workspace: ['googleworkspace', 'Google Workspace'], microsoft_secure_score: ['m365', 'Microsoft 365'],
  jira_cloud: ['jira', 'Jira'], azure_devops: ['azuredevops', 'Azure DevOps'], microsoft_intune: ['intune', 'Microsoft Intune'],
  jamf: ['jamf', 'Jamf'], dependencytrack: ['dependencytrack', 'Dependency-Track'], greenbone: ['greenbone', 'Greenbone'],
  nuclei: ['nuclei', 'Nuclei'], opensearch: ['opensearch', 'OpenSearch'], openai: ['openai', 'OpenAI'], anthropic: ['anthropic', 'Anthropic'],
  xai: ['xai', 'xAI'], nvidia_nim: ['nvidianim', 'NVIDIA NIM'],
}
// Catalog rows that name no product (generic ways in): not shown as a brand.
const NOT_A_BRAND = new Set(['custom_webhook', 'private_connector'])
// PNG marks (Suricata, CrowdSec) and the brands whose owners' rules or licence keep them as plain names even though a path exists.
const IMG: Record<string, [string, number]> = { suricata: ['/brands/suricata.png', 468], crowdsec: ['/brands/crowdsec.png', 396], crowdstrike: ['/brands/crowdstrike.svg', 144] }
const NAME_ONLY = new Set(['aws', 'azure', 'gcp', 'n8n'])
const SHOW_NAME = new Set(['crowdstrike'])
// Not catalog rows, but real: MCP is our own connector (mcp.rfi-irfos.com); Dependabot alerts arrive through the GitHub connector.
const EXTRA: Item[] = [
  { key: 'mcp', name: 'MCP' },
  { key: 'dependabot', name: 'Dependabot', textOnly: true },
  { key: 'crowdstrike', name: 'CrowdStrike', showName: true },
]

function buildBand(): Item[] {
  const entries = catalog.entries.filter(e => !NOT_A_BRAND.has(e.id))
  const all: Item[] = [...entries.map(e => {
    const [key, name] = BAND[e.id] ?? [e.id, e.name]
    return { key, name, img: IMG[key], textOnly: NAME_ONLY.has(key) || !(BRANDS[key] || IMG[key]), showName: SHOW_NAME.has(key) }
  }), ...EXTRA.filter(extra => !entries.some(entry => (BAND[entry.id]?.[0] ?? entry.id) === extra.key)).map(extra => ({ ...extra, img: extra.img ?? IMG[extra.key] }))]
  // Weave marks and plain names evenly so neither clumps (deterministic: catalog order is sorted by id).
  const marks = all.filter(i => !i.textOnly), names = all.filter(i => i.textOnly)
  const out: Item[] = []
  let m = 0, n = 0
  while (m < marks.length || n < names.length) {
    const takeMark = n >= names.length || (m < marks.length && m * names.length <= n * marks.length)
    out.push(takeMark ? marks[m++] : names[n++])
  }
  // Keep the new customer-side CrowdStrike connector beside CrowdSec and the Azure DevOps mark.
  const falconIndex = out.findIndex(item => item.key === 'crowdstrike')
  if (falconIndex >= 0) {
    const [falcon] = out.splice(falconIndex, 1)
    const crowdsecIndex = out.findIndex(item => item.key === 'crowdsec')
    const azureDevOpsIndex = out.findIndex(item => item.key === 'azuredevops')
    const insertAt = crowdsecIndex >= 0 && azureDevOpsIndex > crowdsecIndex ? azureDevOpsIndex : crowdsecIndex + 1
    out.splice(insertAt > 0 ? insertAt : out.length, 0, falcon)
  }
  return out
}
const LOGOS = buildBand()

const H = 26
const CSS = `
.rfi-int { padding: 30px 0 0; margin-bottom: -14px; overflow: hidden; position: relative; background: transparent; }
.rfi-int-track { display: flex; width: max-content; align-items: center; animation: rfi-int-left calc(var(--n) * 7.1s) linear infinite; /* 7,1 s je Eintrag: 376 s bei 53, früher 220 s bei 31 */
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.rfi-int-wrap { -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.rfi-int-track { -webkit-mask-image: none; }
.rfi-int-logo { flex: none; margin: 0 48px; color: var(--text); display: flex; align-items: center; gap: 9px; pointer-events: none; user-select: none; }
.rfi-int-logo span { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 19px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; }
.rfi-int-logo img { display: block; width: auto; }
.rfi-int-logo img.rfi-int-crowdstrike { height: 28px; }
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
          {[0, 1, 2].flatMap(copy => LOGOS.map(({ key, name, textOnly, showName, img }) => {
            const b = BRANDS[key]
            const wide = !!b && b.w > 7
            const mark = img ? (
              <img src={img[0]} alt={showName ? '' : name} height={img[1] > 420 ? 17 : 19} width={Math.round((img[1] > 420 ? 17 : 19) * img[1] / 64)} className={`rfi-int-img${key === 'crowdstrike' ? ' rfi-int-crowdstrike' : ''}`} />
            ) : textOnly ? null : (
              <svg role="img" aria-label={name} viewBox={b.vb} height={wide ? 15 : H} width={Math.round((wide ? 15 : H) * b.w)} className={wide ? 'rfi-int-wide' : undefined}
                dangerouslySetInnerHTML={{ __html: `<title>${name}</title>${b.body}` }} />
            )
            // Marks without a wordmark of their own get the name beside them.
            return (
              <div key={`${copy}-${key}`} className="rfi-int-logo" aria-hidden={copy ? true : undefined} {...(copy ? { 'data-dup': '' } : {})}>
                {mark}
                {(textOnly || showName || (b && b.w <= 1.3)) && <span>{name}</span>}
              </div>
            )
          }))}
        </div>
      </div>
      <p className="rfi-int-line">{line}</p>
    </section>
  )
}
