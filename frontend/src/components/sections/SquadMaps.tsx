// Die zwei Landkarten der Squad-Seite (Simeon 30.12.2026, Auswahl A2 und B2): Agenten als Platten rund um die Mitte
// und der Weg durch den Arbeitsablauf. Die Maße gelten im Koordinatensystem des jeweiligen viewBox.
import { useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { IconDatabase, type Icon as TablerIcon } from '@tabler/icons-react'
import { useScrub } from '../../hooks/useScrub'
import { useRails } from '../../hooks/useRails'
import { useMobile } from './shared'
import type { AgentKey, SquadAgent } from '../../content/squadAgents'
import './SquadMaps.css'

type Point = [number, number]

// Platte in Schrägsicht: Mitte cx/cy, halbe Breite w, halbe Höhe h, Dicke d, abgerundete Ecken
function Plate({ cx, cy, w, h, d = 0, className = '' }: { cx: number; cy: number; w: number; h: number; d?: number; className?: string }) {
  const r = .16, P: Point[] = [[0, -h], [w, 0], [0, h], [-w, 0]]
  const near = (p: Point, q: Point): Point => [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r]
  const at = ([x, y]: Point) => `${cx + x} ${cy + y}`
  const top = P.map((p, i) => `${i ? 'L' : 'M'}${at(near(p, P[(i + 3) % 4]))}Q${at(p)} ${at(near(p, P[(i + 1) % 4]))}`).join('') + 'Z', side = w * .955
  return <g className={`sqm-plate ${className}`}>
    {d > 0 && <><path className="sqm-side" d={top} transform={`translate(0 ${d})`} /><path className="sqm-wall" d={`M${cx - side} ${cy}V${cy + d}L${cx} ${cy + h * .955 + d}L${cx + side} ${cy + d}V${cy}L${cx} ${cy + h * .9}Z`} /></>}
    <path className="sqm-top" d={top} />
  </g>
}
const Flat = ({ icon: Icon, cx, cy, size }: { icon: TablerIcon; cx: number; cy: number; size: number }) =>
  <g className="sqm-icon" transform={`translate(${cx} ${cy}) matrix(.866 .42 -.866 .42 0 0)`}><Icon x={-size / 2} y={-size / 2} size={size} stroke={1.6} aria-hidden /></g>

/* ---------- Agenten: acht Platten um die Mitte, die gewählte hebt sich heraus ---------- */
const RING: Point[] = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]]
const seat = ([c, r]: Point): Point => [372 + (c - r) * 132, 318 + (c + r) * 78]
export function AgentMap({ agents, selected, onSelect, label }: { agents: SquadAgent[]; selected: AgentKey; onSelect: (k: AgentKey) => void; label: string }) {
  const [hx, hy] = seat([1, 1])
  // Von hinten nach vorne zeichnen, damit nahe Platten die fernen verdecken
  const seats = agents.map((agent, i) => ({ agent, depth: RING[i][0] + RING[i][1], at: seat(RING[i]) })).sort((a, b) => a.depth - b.depth)
  const tile = ({ agent, at: [x, y] }: (typeof seats)[number]) => {
    const on = agent.key === selected, pick = () => onSelect(agent.key)
    return <g key={agent.key} className="sqm-agent" data-on={on || undefined} role="button" tabIndex={0} aria-pressed={on} aria-label={agent.name} onClick={pick}
      onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick() } }}>
      <Plate className="sqm-shade" cx={x} cy={y + 14} w={104} h={59} />
      <g className="sqm-lift"><Plate cx={x} cy={y} w={104} h={59} d={12} /><Flat icon={agent.icon} cx={x} cy={y - 6} size={46} /><text x={x} y={y + 40} textAnchor="middle">{agent.name}</text></g>
    </g>
  }
  return <svg className="sqm-map" viewBox="0 214 744 492" role="group" aria-label={label}>
    {seats.map(({ agent, at }) => <path key={agent.key} className="sqm-wire" data-on={agent.key === selected || undefined} d={`M${hx} ${hy + 8}L${at[0]} ${at[1] + 8}`} />)}
    {seats.filter(s => s.depth < 2).map(tile)}
    {seats.filter(s => s.depth === 2).map(tile)}
    <Plate cx={hx} cy={hy} w={70} h={40} d={6} />
    <g className="sqm-core" transform={`translate(${hx} ${hy})`}><ellipse rx="34" ry="19" /><ellipse rx="22" ry="12" /><ellipse rx="6" ry="3.4" /></g>
    {seats.filter(s => s.depth > 2).map(tile)}
  </svg>
}

/* ---------- Einbindung: acht Stationen, verbunden in der Reihenfolge des Ablaufs ---------- */
export type RouteStep = { icon: string; title: string; body: string }
const STATION: Record<string, { at: Point; text: [dx: number, dy: number, w: number]; up?: boolean }> = {
  data: { at: [0, .5], text: [-90, 62, 212] }, hub: { at: [1.05, .5], text: [-62, 74, 226] },
  mcp: { at: [2.2, 0], text: [-130, -62, 230], up: true }, cli: { at: [2.2, 1.25], text: [-70, 54, 220] },
  process: { at: [3.45, 0], text: [-140, -62, 236], up: true }, crosscheck: { at: [3.45, 1.25], text: [-60, 54, 236] },
  deliver: { at: [4.7, 0], text: [-110, -62, 280], up: true }, act: { at: [4.7, 1.25], text: [-60, 54, 236] },
}
const LEGS = [['data', 'hub'], ['hub', 'mcp'], ['hub', 'cli'], ['mcp', 'process'], ['cli', 'process'], ['process', 'crosscheck'], ['crosscheck', 'deliver'], ['deliver', 'act']]
const place = ([c, r]: Point): Point => [215 + c * 196 + r * 118, 560 - c * 66 + r * 88]
export function RouteMap({ steps, icons, feedback, label }: { steps: RouteStep[]; icons: Record<string, TablerIcon>; feedback: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null), narrow = useMobile(900), rails = useRails(narrow)
  useScrub(ref, 'enter')
  const known = steps.filter(s => STATION[s.icon]), order = (i: number) => ({ '--i': i }) as CSSProperties
  if (narrow) return <ol className="sqm-list">{known.map(s => { const Icon = icons[s.icon] ?? IconDatabase; return <li key={s.icon} data-hub={s.icon === 'hub' || undefined}>
    <svg viewBox="-76 -46 152 104" aria-hidden="true"><Plate cx={0} cy={0} w={70} h={39} d={9} /><Flat icon={Icon} cx={0} cy={0} size={38} /></svg><div><h3>{s.title}</h3><p>{s.body}</p></div></li> })}<li className="sqm-list__back">{feedback}</li></ol>
  const act = place(STATION.act.at), back = `M${act[0]} ${act[1] + 178}C${act[0]} 846 760 850 440 806`
  return <div ref={ref} className={rails ? 'sqm-route sqm-route--fx' : 'sqm-route'}><div data-scene>
    <svg viewBox="96 60 1400 800" role="group" aria-label={label}>
      {LEGS.map(([a, b], i) => { const [x, y] = place(STATION[a].at), [X, Y] = place(STATION[b].at), d = `M${x} ${y + 6}L${X} ${Y + 6}`; return <g key={a + b} className="sqm-in" style={order(i + .5)}><path className="sqm-wire" data-on d={d} /><path className="sqm-pulse" pathLength={100} d={d} /></g> })}
      <g className="sqm-in" style={order(8)}><path className="sqm-back" d={back} /><text className="sqm-backlabel" x="880" y="806" textAnchor="middle">{feedback}</text></g>
      {[...known].sort((a, b) => place(STATION[a.icon].at)[1] - place(STATION[b.icon].at)[1]).map(s => {
        const { at, text: [dx, dy, w], up } = STATION[s.icon], [x, y] = place(at), hub = s.icon === 'hub', lift = hub ? 12 : 0
        return <g key={s.icon} className="sqm-in" data-hub={hub || undefined} style={order(known.indexOf(s))}>
          <Plate className="sqm-pad" cx={x} cy={y + 8} w={hub ? 98 : 82} h={hub ? 55 : 46} />
          <Plate cx={x} cy={y - lift} w={hub ? 86 : 70} h={hub ? 48 : 39} d={hub ? 14 : 9} />
          <Flat icon={icons[s.icon] ?? IconDatabase} cx={x} cy={y - lift} size={hub ? 48 : 38} />
          <foreignObject x={x + dx} y={y + dy - (up ? 150 : 0)} width={w} height={up ? 150 : 190}><div className={up ? 'sqm-text sqm-text--up' : 'sqm-text'}><h3>{s.title}</h3><p>{s.body}</p></div></foreignObject>
        </g>
      })}
    </svg>
  </div></div>
}
