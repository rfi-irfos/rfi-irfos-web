// "World Model" page (`#world-model`, nav slot between Systems and Data
// Solutions). DINGIR's own showcase: what it is, real corpus/graph numbers
// (see content/en.ts+de.ts `worldModel.stats` for sourcing notes), the LM vs.
// agent vs. world-model distinction, five causality-chain examples paired
// with a live-events feed, business use cases, and an access request.
// The full 20-chain carousel (CausalChainsSection, ex-homepage widget) was
// tried on this page and pulled again (live feedback 2026-08-31:
// "overstimulates ppl") - this compact five-chain view is the only
// causality-chain presence here now, not a preview of something bigger.
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react'
import {
  IconActivity, IconAlertTriangle, IconBolt, IconBroadcast, IconBug, IconBuildingSkyscraper, IconChartLine,
  IconCircleCheck, IconCloudRain, IconFlame, IconFlask,
  IconMountain, IconRoute, IconShieldLock, IconShip, IconSnowflake, IconTrain,
  IconX,
} from '@tabler/icons-react'
import { IconUsersGroup, IconKey, IconMessageQuestion } from '@tabler/icons-react'
import { FaqItem } from '../FaqItem'
import { upsertJsonLd, faqPageJsonLd } from '../../lib/structuredData'
import { faqPlain } from '../../lib/faqText'
import { Reveal, OUTPUT_TAG_HUES, pageZoom, FilmPanel } from './shared'
import { useLocale } from '../../hooks/useLocale'
import { localeHref } from '../../lib/localeHref'
// Stable URL (Lighthouse R88), see Squad.tsx: the watch page /world-model/film/ links the same file.
// ?v= busts stale browser caches after a re-encode, see Squad.tsx.
const wmHeroDingirFilm = '/media/dingir-world-model-film.mp4?v=20261117'

const hue = (i: number) => OUTPUT_TAG_HUES[i % OUTPUT_TAG_HUES.length]
const hueStyle = (i: number) => ({ '--hue-bg': hue(i).bg, '--hue-border': hue(i).border }) as CSSProperties
const HUE_MAIN = hueStyle(0) // teal, the whole page is one topic - see DataSolutions.tsx's own comment on why hue is per-section not per-card

// Same small pointer-spotlight hook DataSolutions.tsx defines locally for its
// own grids - kept local here too rather than lifted into shared.tsx, since
// exactly two files need it and both already own their copy independently.
function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const onMouseMove = (event: ReactMouseEvent<T>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${(event.clientX - rect.left) / pageZoom()}px`)
    el.style.setProperty('--spot-y', `${(event.clientY - rect.top) / pageZoom()}px`)
  }
  return { ref, onMouseMove }
}

type FeedEntry = { id: string; kind: string; title: string; time: string; detail?: string }

// Each category gets its own icon AND its own color (live feedback: uniform
// teal icons "read as one thing" - a scanning eye needs color to tell seismic
// from maritime from infrastructure at a glance, the way a real ops feed does).
// security/cyber/fire added 2026-09-01, ANOMALY/HUB/PREDICTION/CHANGE removed
// same day - the relay first shipped bi_api's /reasoning/feed (graph-internal
// entries like "SANCTIONED:NK-RKmRD2fUstkjpbfmxVoNg4 --SANCTIONED_UNDER?->
// PROGRAM:US-RUSHAR"), which read as pure jargon (live feedback: "das sagt
// mir genau gar nichts... war eig besser als beim livestream globale
// echtzeitwarnungen drinnen standen nich das reasoning"). worldmodel_feed_
// relay.py now reads world_model/datasets/live/{earthquakes,weather_events,
// conflicts,cyber_attacks,fires} directly instead - real event data with a
// place name and a magnitude, not a graph node ID.
const FEED_META: Record<string, { icon: typeof IconActivity; color: string }> = {
  seismic:        { icon: IconActivity,   color: '#ff6b5e' },
  weather:        { icon: IconCloudRain,  color: '#ffa94d' },
  maritime:       { icon: IconShip,       color: '#4dabf7' },
  infrastructure: { icon: IconTrain,      color: '#94a3b8' },
  model:          { icon: IconBroadcast,  color: 'var(--accent)' },
  security:       { icon: IconShieldLock, color: '#c77dff' },
  cyber:          { icon: IconBug,        color: '#ff6b5e' },
  fire:           { icon: IconFlame,      color: '#ff922b' },
}

// Illustrative fallback, shown only when GET /api/worldmodel-feed is unreachable
// (e.g. plain `vite dev` with no backend/proxy running) or hasn't shipped real
// entries yet. The live-status dot and heading both switch to an explicit
// "example data" state whenever this path is the one actually rendering, so a
// visitor is never shown a placeholder disguised as a live feed.
// Enough rows to fill the column next to the six chain cards; the panel clips whatever does not fit.
const FEED_DISPLAY_COUNT = 14

const FEED_FALLBACK: FeedEntry[] = [
  { id: 'ex-1', kind: 'seismic', title: 'M4.8 aftershock, Sumatra region', time: '07:24 UTC', detail: 'Aftershock probability updated continuously via the Omori-Utsu model against the USGS earthquake feed.' },
  { id: 'ex-2', kind: 'weather', title: 'Heavy rainfall system, Southeast Asia', time: '07:18 UTC', detail: 'Precipitation intensity cross-checked against the affected region\'s historical flood threshold.' },
  { id: 'ex-3', kind: 'maritime', title: 'Vessel reroute, Strait of Hormuz', time: '07:16 UTC', detail: 'AIS position change flagged against the shipping-lane baseline for this route.' },
  { id: 'ex-4', kind: 'infrastructure', title: 'Rail delay cluster, DB network', time: '07:11 UTC', detail: 'Multiple correlated delays on the same line segment within a short window.' },
  { id: 'ex-5', kind: 'model', title: 'Checkpoint evaluated, AUC 0.769', time: '06:58 UTC', detail: 'Nightly retraining run scored against the held-out validation split before acceptance.' },
  { id: 'ex-6', kind: 'fire', title: 'Wildfire perimeter grows, Attica', time: '06:51 UTC', detail: 'Satellite hotspot count compared with the burn perimeter from the previous pass.' },
  { id: 'ex-7', kind: 'cyber', title: 'Ransomware advisory, port operator', time: '06:44 UTC', detail: 'Public advisory linked to the terminal systems it names and the routes they serve.' },
  { id: 'ex-8', kind: 'maritime', title: 'Anchorage queue rises, Rotterdam', time: '06:37 UTC', detail: 'Vessels waiting offshore counted against the seasonal queue baseline.' },
  { id: 'ex-9', kind: 'weather', title: 'Heat alert issued, Po Valley', time: '06:29 UTC', detail: 'Forecast peak temperature compared with the regional grid-load record.' },
  { id: 'ex-10', kind: 'seismic', title: 'M5.1 earthquake, central Chile', time: '06:21 UTC', detail: 'Event matched to nearby ports, mines and power lines within the shaking radius.' },
  { id: 'ex-11', kind: 'infrastructure', title: 'Grid frequency dip, Iberia', time: '06:14 UTC', detail: 'Frequency trace compared with the load-shedding thresholds of the operator.' },
  { id: 'ex-12', kind: 'security', title: 'Route risk raised, Red Sea', time: '06:02 UTC', detail: 'Incident reports aggregated against the insured-route classification.' },
]

function FeedDetailModal({ entry, meta, kindLabel, onClose }: {
  entry: FeedEntry; meta: { icon: typeof IconActivity; color: string }; kindLabel: string; onClose: () => void
}) {
  const Icon = meta.icon
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  // Deliberately scoped to the Live-Feed card itself, not the viewport (live
  // feedback 2026-08-31: a full-viewport-centered modal "wasn't as sleek" as
  // one contained inside the panel it was opened from) - .wm-panel is
  // position:relative, this is position:absolute filling that box exactly.
  return (
    <div className="wm-modal-backdrop" onClick={onClose}>
      <div className="wm-modal wm-card" onClick={ev => ev.stopPropagation()}>
        <button type="button" className="wm-modal-close" onClick={onClose} aria-label="Close"><IconX size={18} /></button>
        <div className="wm-feed-icon wm-modal-icon" style={{ color: meta.color, borderColor: `color-mix(in srgb, ${meta.color} 40%, transparent)` }}><Icon size={22} stroke={1.7} /></div>
        <span className="wm-feed-tag">{kindLabel}</span>
        <h3 className="wm-modal-title">{entry.title}</h3>
        <div className="wm-feed-time">{entry.time}</div>
        {entry.detail && <p className="wm-modal-detail">{entry.detail}</p>}
      </div>
    </div>
  )
}

function LiveFeedWidget() {
  const { t } = useLocale()
  const w = t.worldModel
  const [entries, setEntries] = useState<FeedEntry[] | null>(null)
  const [live, setLive] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/worldmodel-feed')
      .then(res => { if (!res.ok) throw new Error(String(res.status)); return res.json() })
      // A successful, empty array (e.g. right after a backend restart, before
      // the relay's next 5-minute tick lands) is still "live" - it's a real,
      // reachable response, just momentarily empty. Only a thrown error
      // (network failure or non-2xx below) means "not reachable".
      .then((data: FeedEntry[]) => { if (!cancelled && Array.isArray(data)) { setEntries(data); setLive(true) } })
      .catch(() => { if (!cancelled) { setEntries(FEED_FALLBACK); setLive(false) } })
    return () => { cancelled = true }
  }, [])

  // Capped display (live feedback 2026-09-13): the relay posts up to 25 real
  // entries, but the panel was designed around the 5-item fallback list -
  // showing all 25 turns it into a dense, constantly-scrolling list next to
  // the calmer 5-row chains panel. Slice to the newest FEED_DISPLAY_COUNT
  // instead of the full batch; ingestion/storage still keeps all of them.
  const rows = (entries ?? FEED_FALLBACK).slice(0, FEED_DISPLAY_COUNT)
  const openEntry = rows.find(r => r.id === openId) ?? null

  return (
    <div className="wm-panel-col">
    <div className="wm-panel wm-card">
      <div className="wm-chain-list wm-feed-list">
      {rows.length === 0 && <p style={{ color: 'var(--text2)', fontSize: 'var(--fs-small)' }}>{w.liveFeed.empty}</p>}
      {rows.map(entry => {
        const meta = FEED_META[entry.kind] ?? FEED_META.model
        const Icon = meta.icon
        const kindLabel = w.liveFeed.kinds[entry.kind] ?? entry.kind
        return (
          <div key={entry.id} className="wm-feed-item">
          <button type="button" className="wm-feed-row" onClick={() => setOpenId(entry.id)}>
            <div className="wm-feed-icon" style={{ color: meta.color, borderColor: `color-mix(in srgb, ${meta.color} 40%, transparent)` }}><Icon size={17} stroke={1.7} /></div>
            <div className="wm-feed-body">
              <div className="wm-feed-title">{entry.title}</div>
              <div className="wm-feed-time">{entry.time}</div>
            </div>
            <span className="wm-feed-tag">{kindLabel}</span>
            {live && <span className="wm-feed-new"><IconCircleCheck size={11} />{w.liveFeed.newBadge}</span>}
          </button>
          </div>
        )
      })}
      </div>
      {openEntry && (
        <FeedDetailModal
          entry={openEntry}
          meta={FEED_META[openEntry.kind] ?? FEED_META.model}
          kindLabel={w.liveFeed.kinds[openEntry.kind] ?? openEntry.kind}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
    </div>
  )
}

// Only the icon keys actually used by the five curated chains shown here
// (content/*.ts `causalChains.chains[i].icon`) - not the full ~150-key dict
// CausalChains.tsx owns, since only these five are ever rendered on this page.
const CHAIN_ICONS: Record<string, typeof IconActivity> = {
  seismic: IconActivity, rain: IconCloudRain, mountain: IconMountain,
  snowflake: IconSnowflake, shield: IconShieldLock, ship: IconShip, bolt: IconBolt,
}
// Six of the 20 register chains, trigger plus five traced steps each (Simeon 2026-12-01: deeper chains, a sixth card, one colour per card).
const CHAIN_STEPS = 6
const CHAIN_PICK = [0, 1, 3, 4, 8, 9]

function ChainsPreview() {
  const { t } = useLocale()
  const all = t.causalChains.chains ?? []
  const chains = CHAIN_PICK.map(i => all[i]).filter(Boolean)
  return (
    <div className="wm-panel-col">
    <div className="wm-panel wm-card">
      <div className="wm-chaincards">
      {chains.map((chain, ci) => {
        const ChainIcon = CHAIN_ICONS[chain.icon] ?? IconActivity
        const steps = chain.nodes.slice(1, CHAIN_STEPS)
        return (
          <div key={chain.title} className="wm-chaincard" style={{ ['--cc' as string]: `var(--ic-${ci + 1})` }}>
            <div className="wm-chaincard-head"><span className="wm-chaincard-ic"><ChainIcon size={15} stroke={1.8} /></span>{chain.nodes[0]}</div>
            <ol className="wm-chaincard-steps">
              {steps.map((node, j) => <li key={j} className={j === steps.length - 1 ? 'is-end' : undefined}><span className="wm-chaincard-num">{j + 1}</span>{node}</li>)}
            </ol>
          </div>
        )
      })}
      </div>
    </div>
    </div>
  )
}

// The hero panel used to be a screenshot slideshow with a zoom/pan lightbox
// (2026-09-01). Since 2026-10-26 it plays the 60s DINGIR world-model film as a
// muted 16:9 loop, and "view fullscreen" puts the film itself into the
// browser's fullscreen (Simeon). Same FilmPanel as Squad's hero.
function WorldGraphVisual() {
  const { locale } = useLocale()
  return <FilmPanel src={wmHeroDingirFilm} className="wm-graph-panel" watchHref="/world-model/film/" video={locale === 'de'
    ? { name: 'DINGIR, das Weltmodell von RFI-IRFOS', description: 'Produktfilm: DINGIR (Dynamic Interaction Network & Graph Intelligence Runtime) zeigt historische Datensätze, Echtzeit-Messwerte und ihre Verbindungen auf einem Globus.', thumbnail: '/media/dingir-world-model-film.jpg', uploadDate: '2026-10-26', duration: 'PT1M' }
    : { name: 'DINGIR, the world model by RFI-IRFOS', description: 'Product film: DINGIR (Dynamic Interaction Network & Graph Intelligence Runtime) shows historical records, real-time readings and their connections on one globe.', thumbnail: '/media/dingir-world-model-film.jpg', uploadDate: '2026-10-26', duration: 'PT1M' }} />
}

function HeroBlock({ onApiRequest }: { onApiRequest: () => void }) {
  const { t, locale } = useLocale()
  const w = t.worldModel
  return (
    <div className="wm-wrap wm-hero">
      <Reveal>
        <div className="wm-hero-copy">
          <h1>{w.heading}</h1>
          <p>{w.intro}</p>
          <div className="wm-hero-ctas">
            {/* Same shape as Squad's hero (2026-10-26, Simeon): the page's own ask as
                the primary button, the sibling product as the secondary link. Was
                "Explore" (scroll to use cases) + "Request API access". */}
            <a href={localeHref('/squad/', locale)} className="wm-btn-secondary"><IconUsersGroup size={18} stroke={2} aria-hidden />{w.squadLinkLabel}</a>
            <button className="wm-btn-primary" onClick={onApiRequest}><IconKey size={18} stroke={2} aria-hidden />{w.apiCta}</button>
          </div>
        </div>
      </Reveal>
      <Reveal delay={1}><WorldGraphVisual /></Reveal>
    </div>
  )
}

// One soft colour per KPI visualizer (tokens --ic-N, index.css), so the six cards read as six different things.
const STAT_IC = [1, 3, 2, 4, 5, 6]

type LiveStats = { nodes: number; edges: number; live_observations: number; live_streams: number; as_of: string }

// The bake's own numbers (relay -> /api/worldmodel-stats, 19.11.2026). The fixed texts in content/*.ts
// stay as the fallback until the first numbers arrive, so the section never shows a blank card.
function useLiveStats(): LiveStats | null {
  const [stats, setStats] = useState<LiveStats | null>(null)
  useEffect(() => {
    let cancelled = false
    fetch('/api/worldmodel-stats')
      .then(res => (res.ok ? res.json() : null))
      .then((d: LiveStats | null) => { if (!cancelled && d && typeof d.nodes === 'number' && /^\d{4}-\d{2}-\d{2}$/.test(d.as_of)) setStats(d) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  return stats
}

function StatsRow() {
  const { t, locale } = useLocale()
  const live = useLiveStats()
  const base = t.worldModel.stats
  const s: typeof base = { ...base }
  if (live) {
    const nf = new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-US')
    s.live = { ...base.live, value: nf.format(live.live_observations) }
    s.nodes = { ...base.nodes, value: nf.format(live.nodes) }
    s.edges = { ...base.edges, value: nf.format(live.edges) }
    s.streams = { ...base.streams, value: nf.format(live.live_streams) }
  }
  const keys: (keyof typeof s)[] = ['historical', 'live', 'nodes', 'edges', 'streams', 'domains']
  return (
    <Reveal>
      <div className="wm-statband wm-statband--k1">
        {keys.map((key, i) => (
          <div key={key} className="wm-statband-cell" style={{ ['--sc' as string]: `var(--ic-${STAT_IC[i]})` }}>
            <span className="wm-statband-value">{s[key].value}</span>
            <span className="wm-statband-label">{s[key].label}</span>
            <span className="wm-statband-sub">{s[key].sub}</span>
            <span className="wm-statband-bar" aria-hidden="true" />
          </div>
        ))}
      </div>
    </Reveal>
  )
}

type CompareArt = { prompt: string; words: string[]; tools: string[]; days: string[]; chain: string[]; lmNote: string; agentNote: string; lag: string[]; wmNote: string }
type CompareKey = 'lm' | 'agent' | 'wm'

const LM_PROBS = [62, 23, 9]

function ArtLm({ a }: { a: CompareArt }) {
  return (
    <svg viewBox="0 0 300 190" fill="none" className="wm-cmp-art" aria-hidden="true">
      <g fill="color-mix(in srgb, var(--text) 9%, transparent)">
        <rect x="24" y="12" width="120" height="5" rx="2.5" /><rect x="150" y="12" width="70" height="5" rx="2.5" />
        <rect x="24" y="22" width="80" height="5" rx="2.5" /><rect x="110" y="22" width="130" height="5" rx="2.5" />
      </g>
      <rect x="20" y="40" width="260" height="40" rx="12" className="wm-cmp-glass" />
      <text x="36" y="65" className="wm-cmp-t wm-cmp-t--lg">{a.prompt}</text>
      <rect x="196" y="51" width="2" height="18" rx="1" fill="var(--accent)" className="wm-cmp-caret" />
      {a.words.map((wd, i) => {
        const y = 98 + i * 26
        const on = i === 0
        return (
          <g key={wd}>
            <text x="28" y={y + 13} className={'wm-cmp-t' + (on ? ' wm-cmp-t--acc' : ' wm-cmp-t--dim')}>{wd}</text>
            <rect x="108" y={y + 3} width="140" height="12" rx="6" fill="color-mix(in srgb, var(--text) 6%, transparent)" />
            <rect x="108" y={y + 3} width={140 * LM_PROBS[i] / 100} height="12" rx="6" fill={on ? 'var(--accent)' : 'color-mix(in srgb, var(--text) 22%, transparent)'} opacity={on ? 0.9 : 1} className="wm-cmp-bar" style={{ animationDelay: `${i * 0.12}s` }} />
            <text x="276" y={y + 13} textAnchor="end" className={'wm-cmp-t wm-cmp-t--small' + (on ? ' wm-cmp-t--acc' : '')}>{LM_PROBS[i]}%</text>
          </g>
        )
      })}
      <text x="150" y="184" textAnchor="middle" className="wm-cmp-t wm-cmp-t--small">{a.lmNote}</text>
    </svg>
  )
}

const AGENT_BOX: [number, number][] = [[20, 62], [20, 134], [208, 62], [208, 134]]

function ArtAgent({ a }: { a: CompareArt }) {
  return (
    <svg viewBox="0 0 300 190" fill="none" className="wm-cmp-art" aria-hidden="true">
      <rect x="100" y="6" width="100" height="28" rx="14" className="wm-cmp-glass" />
      <text x="150" y="24" textAnchor="middle" className="wm-cmp-t">{a.agentNote}</text>
      <path d="M150 34v46" stroke="var(--accent)" strokeOpacity=".6" strokeDasharray="3 5" className="wm-cmp-flow" />
      <g stroke="var(--accent)" strokeOpacity=".55" strokeDasharray="3 5" strokeLinecap="round" className="wm-cmp-flow">
        <path d="M134 108 92 76" /><path d="M134 120 92 148" /><path d="M166 108 208 76" /><path d="M166 120 208 148" />
      </g>
      <circle cx="150" cy="114" r="34" fill="color-mix(in srgb, var(--accent) 6%, transparent)" className="wm-cmp-halo" />
      <circle cx="150" cy="114" r="22" fill="var(--wm-surface)" stroke="var(--accent)" strokeWidth="1.6" />
      <circle cx="150" cy="114" r="11" fill="color-mix(in srgb, var(--accent) 22%, transparent)" stroke="var(--accent)" strokeWidth="1.4" />
      <circle cx="150" cy="114" r="3.5" fill="var(--accent)" />
      {AGENT_BOX.map(([x, y], i) => (
        <g key={i}>
          <rect x={x} y={y} width="72" height="28" rx="9" className="wm-cmp-glass" />
          <text x={x + 36} y={y + 18} textAnchor="middle" className="wm-cmp-t">{a.tools[i]}</text>
          <circle cx={x < 150 ? x + 72 : x} cy={y} r="8" fill="var(--wm-surface)" stroke="var(--accent)" strokeWidth="1.2" />
          <text x={x < 150 ? x + 72 : x} y={y + 3.5} textAnchor="middle" className="wm-cmp-t wm-cmp-t--num">{i + 1}</text>
        </g>
      ))}
    </svg>
  )
}

const WM_DAY_X = [40, 118, 196, 274]

function ArtWm({ a }: { a: CompareArt }) {
  return (
    <svg viewBox="0 0 320 196" fill="none" className="wm-cmp-art" aria-hidden="true">
      {WM_DAY_X.map(x => <path key={x} d={`M${x} 26v138`} stroke="var(--wm-border)" strokeDasharray="2 4" />)}
      <path d="M14 166h292" stroke="var(--wm-border)" />
      {a.days.map((d, i) => <text key={d} x={WM_DAY_X[i]} y="184" textAnchor="middle" className="wm-cmp-t wm-cmp-t--small">{d}</text>)}
      <g stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round">
        <path d="M40 126 118 76" /><path d="M118 76 196 44" /><path d="M118 76 196 112" />
        <path d="M196 112 274 100" strokeDasharray="4 4" className="wm-cmp-flow" />
      </g>
      <g fill="var(--accent)" opacity=".14" className="wm-cmp-halo">
        <circle cx="40" cy="126" r="15" /><circle cx="118" cy="76" r="15" /><circle cx="196" cy="112" r="15" />
      </g>
      <g fill="var(--wm-surface)" stroke="var(--accent)" strokeWidth="2">
        <circle cx="40" cy="126" r="7.5" /><circle cx="118" cy="76" r="7.5" /><circle cx="196" cy="44" r="6.5" /><circle cx="196" cy="112" r="7.5" />
      </g>
      <circle cx="274" cy="100" r="8" stroke="var(--accent)" strokeWidth="1.6" strokeDasharray="3 3" />
      <text x="40" y="150" textAnchor="middle" className="wm-cmp-t">{a.chain[0]}</text>
      <text x="118" y="58" textAnchor="middle" className="wm-cmp-t">{a.chain[1]}</text>
      <text x="208" y="48" className="wm-cmp-t">{a.chain[2]}</text>
      <text x="196" y="136" textAnchor="middle" className="wm-cmp-t">{a.chain[3]}</text>
      <text x="274" y="124" textAnchor="middle" className="wm-cmp-t wm-cmp-t--acc">{a.chain[4]}</text>
      <text x="70" y="94" textAnchor="middle" className="wm-cmp-t wm-cmp-t--lag">{a.lag[0]}</text>
      <text x="150" y="110" textAnchor="middle" className="wm-cmp-t wm-cmp-t--lag">{a.lag[1]}</text>
      <text x="236" y="94" textAnchor="middle" className="wm-cmp-t wm-cmp-t--lag">{a.lag[2]}</text>
      <rect x="14" y="2" width="150" height="20" rx="10" className="wm-cmp-glass" />
      <path d="m24 12 3 3 6-6" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <text x="40" y="16" className="wm-cmp-t wm-cmp-t--small wm-cmp-t--strong">{a.wmNote}</text>
    </svg>
  )
}

const COMPARE_KEYS: CompareKey[] = ['lm', 'agent', 'wm']
const COMPARE_ART = { lm: ArtLm, agent: ArtAgent, wm: ArtWm }

function ComparisonBlock({ onTalk }: { onTalk: () => void }) {
  const { t } = useLocale()
  const c = t.worldModel.comparison
  const [active, setActive] = useState<CompareKey>('wm')
  const idx = COMPARE_KEYS.indexOf(active)
  return (
    <div className="wm-wrap">
      <Reveal><div className="wm-section-head wm-section-head--gapped"><h2>{c.heading}</h2><p>{c.sub}</p></div></Reveal>
      <Reveal>
        <div className="wm-cmp">
          <div className="wm-cmp-seg" role="tablist" style={{ '--i': idx } as CSSProperties}>
            <span className="wm-cmp-thumb" aria-hidden="true" />
            {COMPARE_KEYS.map(k => (
              <button key={k} type="button" role="tab" aria-selected={active === k} className={active === k ? 'is-on' : undefined} onClick={() => setActive(k)}>{c[k].tab}</button>
            ))}
          </div>
          <div className="wm-cmp-panes wm-card">
            {COMPARE_KEYS.map(k => {
              const Art = COMPARE_ART[k]
              return (
                <div key={k} role="tabpanel" aria-hidden={active !== k} className={'wm-cmp-pane' + (active === k ? ' is-on' : '')}>
                  <div className="wm-cmp-visual"><Art a={c.art} /></div>
                  <div className="wm-cmp-text">
                    <h3>{c[k].title}</h3>
                    <p>{c[k].body}</p>
                    <span className="wm-compare-verdict">{c[k].verdict}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Reveal>
      <Reveal>
        <div className="wm-about">
          {c.about.map(p => <p key={p}>{p}</p>)}
          <button type="button" className="wm-btn-primary wm-about-cta" onClick={onTalk}>{c.aboutCta}</button>
        </div>
      </Reveal>
    </div>
  )
}

const USE_CASE_IB = [4, 1, 8, 2, 7, 5]
const USE_CASE_ICONS = [IconAlertTriangle, IconRoute, IconChartLine, IconShieldLock, IconFlask, IconBuildingSkyscraper]

function UseCasesGrid() {
  const { t } = useLocale()
  const u = t.worldModel.useCases
  const spot = useSpotlight<HTMLDivElement>()
  return (
    <div id="wm-usecases" className="wm-wrap">
      <Reveal><div className="wm-section-head wm-section-head--gapped"><h2>{u.heading}</h2><p>{u.sub}</p></div></Reveal>
      <div className="wm-section-box wm-section-box--bare">
      <div ref={spot.ref} className="wm-usecase-grid" style={HUE_MAIN} onMouseMove={spot.onMouseMove}>
        {u.cards.map((card, i) => {
          const Icon = USE_CASE_ICONS[i]
          return (
            <Reveal key={card.title} delay={(i % 3) + 1} style={{ height: '100%' }}>
              <article className="wm-card">
                <div className="wm-usecase-head">
                  <div className="wm-compare-icon rfi-icon-pop" style={{ ['--ib' as string]: `var(--ib-${USE_CASE_IB[i]})` }}><Icon size={19} stroke={1.6} /></div>
                  <h3>{card.title}</h3>
                </div>
                <p>{card.body} {card.body2}</p>
              </article>
            </Reveal>
          )
        })}
      </div>
      </div>
    </div>
  )
}

// API access (Simeon 18.11.; DINGIR is no longer early access): a clean request card. The button opens the same pop-up as the Managed SOC
// band (PublicSite.tsx), so the enquiry goes through the contact form's relay with the topic "DINGIR API access".
function EarlyAccessCard({ onRequest }: { onRequest: () => void }) {
  const { t } = useLocale()
  const e = t.worldModel.earlyAccess
  // FAQPage JSON-LD from exactly the visible questions, removed again when the page unmounts.
  useEffect(() => {
    upsertJsonLd('ld-faqpage', faqPageJsonLd(e.faq.map(([q, a]) => [q, faqPlain(a)] as const)))
    return () => { document.getElementById('ld-faqpage')?.remove() }
  }, [e.faq])
  return (
    <div className="wm-wrap wm-early-narrow">
      <Reveal>
        <div className="wm-early wm-card">
          <div className="wm-compare-icon wm-early-icon"><IconKey size={22} stroke={1.7} /></div>
          <h3>{e.heading}</h3>
          <p>{e.sub}</p>
          <button type="button" className="wm-btn-primary wm-early-cta" data-testid="early-access-request" onClick={onRequest}>{e.cta}</button>
        </div>
      </Reveal>
      <Reveal><h2 className="wm-faq-head">{e.faqHeading}</h2></Reveal>
      <div className="svc-faq">
        {e.faq.map(([q, a], i) => <Reveal key={q} delay={(i % 2) + 1}><FaqItem q={q} a={a} id={`wm-faq-${i}`} /></Reveal>)}
      </div>
      <Reveal><div className="svc-ask rfi-glass-flat rfi-glass-solid">
        <div className="data-icon rfi-ri-box"><IconMessageQuestion size={26} stroke={1.6} /></div>
        <div className="svc-ask-copy"><h3>{e.askHeading}</h3><p>{e.askBody}</p></div>
        <button type="button" className="data-cta svc-ask-btn" onClick={onRequest}>{e.askCta}</button>
      </div></Reveal>
    </div>
  )
}

export function WorldModelSection({ onRequestEarlyAccess }: { onRequestEarlyAccess: () => void }) {
  const { t } = useLocale()
  const w = t.worldModel
  const scrollToApi = () => document.querySelector('.wm-early')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  return (
    <div className="wm">
      <section className="wm-section"><HeroBlock onApiRequest={scrollToApi} /></section>
      <section id="wm-comparison" className="wm-section"><ComparisonBlock onTalk={onRequestEarlyAccess} /></section>
      <section id="wm-reasoning" className="wm-section">
        <div className="wm-wrap">
          {/* Reverted 2026-09-13 (Simeon, second look): boxing the heading
              matched ComparisonBlock/UseCasesGrid's own framed-head pattern,
              but read as too much "boxed software chrome" once live. Every
              section head on this page (and Squad's) now sits bare on the
              page background - only the actual content grid gets the framed
              .wm-section-box. */}
          <Reveal>
            <div className="wm-section-head wm-section-head--gapped">
              <h2>{w.reasoningIntro.heading}</h2>
              <p>{w.reasoningIntro.sub}</p>
            </div>
          </Reveal>
          <StatsRow />
          <div className="wm-section-box">
            <div className="wm-split">
              {/* Same two-tier contrast as the comparison box (live feedback
                  2026-08-31: without a darker outer frame, the navy card
                  surface reads as flat grey instead of blue - the darker
                  --bg box around it is what makes --wm-surface read as blue
                  by contrast, not the card colour itself). */}
              <Reveal><ChainsPreview /></Reveal>
              <Reveal delay={1}><LiveFeedWidget /></Reveal>
            </div>
          </div>
        </div>
      </section>
      <section className="wm-section"><UseCasesGrid /></section>
      <section className="wm-section wm-section--last"><EarlyAccessCard onRequest={onRequestEarlyAccess} /></section>
    </div>
  )
}
