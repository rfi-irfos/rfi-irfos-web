// "Integrates with" band under the hero (Simeon 18.11.): one slow row of logos, the line below. Each mark
// is a tool the customer portal really connects (app/api/v1/integrations) and has a freely usable logo;
// the others appear as plain text names until their owners' brand files are cleared (Simeon 29.11.: the band had fallen
// behind the connector catalog; every live or GRC-export entry of rfi-soc lib/connector-catalog.ts is now in it). Marks are recoloured to the text colour; brands whose
// guidelines forbid recolouring (AWS, Azure, Google Cloud) appear as plain text names (Simeon 18.11.).
import { useEffect, useRef } from 'react'
import { useLocale } from '../../hooks/useLocale'
import { BRANDS } from './integrationBrandPaths'

const LOGOS: { key: string; name: string; textOnly?: boolean; img?: [string, number] }[] = [
  { key: 'github', name: 'GitHub' },
  { key: 'okta', name: 'Okta', textOnly: true },
  { key: 'aws', name: 'AWS', textOnly: true },
  { key: 'vanta', name: 'Vanta', textOnly: true },
  { key: 'gitlab', name: 'GitLab' },
  { key: 'slack', name: 'Slack', textOnly: true },
  { key: 'azure', name: 'Microsoft Azure', textOnly: true },
  { key: 'personio', name: 'Personio', textOnly: true },
  { key: 'anthropic', name: 'Anthropic' },
  { key: 'cloudflare', name: 'Cloudflare', textOnly: true },
  { key: 'gcp', name: 'Google Cloud', textOnly: true },
  { key: 'drata', name: 'Drata', textOnly: true },
  { key: 'k8s', name: 'Kubernetes' },
  { key: 'jira', name: 'Jira', textOnly: true },
  { key: 'supabase', name: 'Supabase' },
  { key: 'googleworkspace', name: 'Google Workspace', textOnly: true },
  { key: 'n8n', name: 'n8n', textOnly: true },
  { key: 'snyk', name: 'Snyk', textOnly: true },
  { key: 'mcp', name: 'MCP' },
  { key: 'hibob', name: 'HiBob', textOnly: true },
  { key: 'wazuh', name: 'Wazuh', textOnly: true },
  { key: 'm365', name: 'Microsoft 365', textOnly: true },
  { key: 'opensearch', name: 'OpenSearch' },
  { key: 'pagerduty', name: 'PagerDuty', textOnly: true },
  { key: 'zeek', name: 'Zeek', textOnly: true },
  { key: 'jamf', name: 'Jamf', textOnly: true },
  { key: 'suricata', name: 'Suricata', img: ['/brands/suricata.png', 468] },
  { key: 'knowbe4', name: 'KnowBe4', textOnly: true },
  { key: 'xai', name: 'xAI', textOnly: true },
  { key: 'bamboohr', name: 'BambooHR', textOnly: true },
  { key: 'elevenlabs', name: 'ElevenLabs' },
  { key: 'azuredevops', name: 'Azure DevOps', textOnly: true },
  { key: 'greenbone', name: 'Greenbone', textOnly: true },
  { key: 'jumpcloud', name: 'JumpCloud', textOnly: true },
  { key: 'falco', name: 'Falco' },
  { key: 'kertos', name: 'Kertos', textOnly: true },
  { key: 'defectdojo', name: 'DefectDojo', textOnly: true },
  { key: 'crowdsec', name: 'CrowdSec', img: ['/brands/crowdsec.png', 396] },
  { key: 'intune', name: 'Microsoft Intune', textOnly: true },
  { key: 'dependencytrack', name: 'Dependency-Track', textOnly: true },
  { key: 'openai', name: 'OpenAI' },
  { key: 'langsmith', name: 'LangSmith', textOnly: true },
  { key: 'thehive', name: 'TheHive' },
  { key: 'scytale', name: 'Scytale', textOnly: true },
  { key: 'nuclei', name: 'Nuclei', textOnly: true },
  { key: 'perplexity', name: 'Perplexity' },
  { key: 'nvidianim', name: 'NVIDIA NIM', textOnly: true },
  { key: 'zap', name: 'OWASP ZAP', textOnly: true },
  { key: 'trivy', name: 'Trivy' },
  { key: 'entra', name: 'Microsoft Entra ID', textOnly: true },
  { key: 'snowflake', name: 'Snowflake' },
  { key: 'dependabot', name: 'Dependabot', textOnly: true },
  { key: 'pinecone', name: 'Pinecone' },
]

const H = 26
const CSS = `
.rfi-int { padding: 30px 0 0; margin-bottom: -14px; overflow: hidden; position: relative; background: transparent; }
.rfi-int-track { display: flex; width: max-content; align-items: center; animation: rfi-int-left 376s linear infinite;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.rfi-int-wrap { -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.rfi-int-track { -webkit-mask-image: none; }
.rfi-int-logo { flex: none; margin: 0 48px; color: var(--text); display: flex; align-items: center; gap: 9px; pointer-events: none; user-select: none; }
.rfi-int-logo span { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 19px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; }
.rfi-int-logo img { display: block; width: auto; }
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
}
/* Desktop-Browser (Simeon 21.11. abends): Logos größer und mittig in den 80px, die der Hero unten frei lässt (Hero.tsx). */
@media (min-width: 761px) {
  .rfi-int { padding-top: 22px; }
  .rfi-int-wrap { zoom: 1.2; }
  /* zoom macht die Spur 1,2-mal breiter: Dauer mitwachsen lassen, damit das Tempo bleibt (376s x 1,2). */
  .rfi-int-track { animation-duration: 451s; }
}
@keyframes rfi-int-left { to { transform: translateX(-33.3333%); } }
/* Installierte App (PWA): schneller als im Browser (Simeon 18.11.). */
@media (display-mode: standalone), (display-mode: fullscreen) { .rfi-int-track { animation-duration: 205s; } }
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
.rfi-int[data-fill] .rfi-int-track { animation-duration: 267s; } /* 205s x 1,3, gleiches Tempo wie vorher */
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
        <div className="rfi-int-track">
          {[0, 1, 2].flatMap(copy => LOGOS.map(({ key, name, textOnly, img }) => {
            const b = BRANDS[key]
            const wide = !!b && b.w > 7
            const mark = img ? (
              <img src={img[0]} alt={name} height={img[1] > 420 ? 17 : 19} width={Math.round((img[1] > 420 ? 17 : 19) * img[1] / 64)} className="rfi-int-img" />
            ) : textOnly ? null : (
              <svg role="img" aria-label={name} viewBox={b.vb} height={wide ? 15 : H} width={Math.round((wide ? 15 : H) * b.w)} className={wide ? 'rfi-int-wide' : undefined}
                dangerouslySetInnerHTML={{ __html: `<title>${name}</title>${b.body}` }} />
            )
            // Marks without a wordmark of their own get the name beside them.
            return (
              <div key={`${copy}-${key}`} className="rfi-int-logo" aria-hidden={copy ? true : undefined} {...(copy ? { 'data-dup': '' } : {})}>
                {mark}
                {(textOnly || (b && b.w <= 1.3)) && <span>{name}</span>}
              </div>
            )
          }))}
        </div>
      </div>
      <p className="rfi-int-line">{line}</p>
    </section>
  )
}
