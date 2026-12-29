/* eslint-disable react-refresh/only-export-components */
// PROTOTYP: gezeichnete Szenen. Der Fortschritt --t (0..1) kommt vom Scrollen (hooks/useScrub),
// jedes Teil (K) hat darin sein eigenes Zeitfenster a..b. Schleifen laufen nur in der aktiven Szene.
import type { CSSProperties, ReactNode } from 'react'

type Kind = 'in' | 'out' | 'draw' | 'move' | 'grow' | 'pop' | 'rise' | 'stamp'
function K({ a, b, kind = 'in', dx = 0, dy = 0, children }: { a: number; b: number; kind?: Kind; dx?: number; dy?: number; children: ReactNode }) {
  return <g className={`k k-${kind}`} style={{ '--a': a, '--b': b, '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties}>{children}</g>
}
const Svg = ({ children, box = '0 0 600 440' }: { children: ReactNode; box?: string }) =>
  <svg className="scene" viewBox={box} aria-hidden="true">{children}</svg>
const rand = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s) }

const Check = ({ x, y, r = 18, cls = 'f-tone' }: { x: number; y: number; r?: number; cls?: string }) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} className={cls} /><path d={`M${-r * .42} 0l${r * .3} ${r * .34}l${r * .56} ${-r * .66}`} className="s-ink" /></g>
)
const Cross = ({ x, y, r = 18 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} className="f-bad" /><path d={`M${-r * .34} ${-r * .34}L${r * .34} ${r * .34}M${r * .34} ${-r * .34}L${-r * .34} ${r * .34}`} className="s-ink" /></g>
)
// Fahrendes Paket: läuft als Schleife einen Pfad entlang.
const Packet = ({ d, delay = 0, dur = 2.4, bad }: { d: string; delay?: number; dur?: number; bad?: boolean }) =>
  <circle r="6" className={`packet ${bad ? 'f-bad' : 'f-tone'}`} style={{ offsetPath: `path('${d}')`, animationDuration: `${dur}s`, animationDelay: `${-delay}s` } as CSSProperties} />

/* ---------- Ablauf ---------- */
function Access() {
  const link = 'M262 220H372'
  return <Svg>
    <K a={0} b={.25} dx={-60}>
      <rect x="22" y="60" width="240" height="320" rx="20" className="sf" />
      <path d="M22 104H262" className="ln" />
      <circle cx="46" cy="82" r="6" className="f-dim" /><circle cx="66" cy="82" r="6" className="f-dim" /><circle cx="86" cy="82" r="6" className="f-dim" />
    </K>
    {[120, 84, 142, 100, 128, 70].map((w, i) => (
      <K key={i} a={.08 + i * .04} b={.24 + i * .04} dx={-30}>
        <path d={`M48 ${128 + i * 40}h10l4 5h14v15h-28z`} className={i % 3 ? 's-dim' : 's-tone'} />
        <rect x="90" y={132 + i * 40} width={w} height="10" rx="5" className={i % 3 ? 'f-dim' : 'f-soft'} />
      </K>
    ))}
    <K a={.15} b={.4} dx={60}>
      <rect x="372" y="110" width="206" height="220" rx="20" className="sf" />
      <g transform="translate(475 220)"><g className="spin">{[0, 30, 60, 90, 120, 150].map(r => <path key={r} d="M0 -52V52" className="s-tone" transform={`rotate(${r})`} />)}</g><circle r="16" className="f-surface" /></g>
    </K>
    <K a={.35} b={.6} kind="draw"><path d={link} pathLength={1} className="s-tone thick" /></K>
    <K a={.72} b={.8}>{[0, .6, 1.2, 1.8].map(d => <Packet key={d} d={link} delay={d} />)}</K>
    {/* Schloss an der Verbindung: der Bügel springt auf, sobald der Schlüssel da ist */}
    <K a={.5} b={.72} kind="move" dy={-16}><path d="M301 214v-22a16 16 0 0 1 32 0v22" className="s-text thick" /></K>
    <rect x="290" y="212" width="54" height="44" rx="12" className="f-text" />
    <circle cx="317" cy="231" r="6" className="f-surface" /><path d="M317 231v12" className="s-surface" />
    <K a={.2} b={.55} kind="move" dy={-104}>
      <g transform="translate(317 392)"><circle r="17" className="s-tone thick" /><path d="M0 -17v-40M0 -52h14M0 -38h10" className="s-tone thick" /></g>
    </K>
  </Svg>
}

function Examine() {
  const cells = Array.from({ length: 126 }, (_, i) => ({ c: i % 14, r: Math.floor(i / 14), i }))
  const bad = new Set([17, 38, 52, 75, 97, 109])
  return <Svg>
    {cells.map(({ c, r, i }) => {
      const a = c / 14 * .72 + rand(i) * .08
      return <g key={i}>
        <rect x={34 + c * 38} y={50 + r * 38} width="30" height="30" rx="8" className="sf" />
        <K a={a} b={a + .1} kind="pop"><rect x={34 + c * 38} y={50 + r * 38} width="30" height="30" rx="8"
          className={bad.has(i) ? 'f-bad beat' : 'f-tone twinkle'} style={{ animationDelay: `${-rand(i + 3) * 5}s`, '--o': .25 + rand(i + 9) * .6 } as CSSProperties} /></K>
      </g>
    })}
    <K a={0} b={.82} kind="move" dx={532}>
      <path d="M32 28V412" className="s-text thick" />
      {[88, 164, 278, 354].map(y => <g key={y}><circle cx="32" cy={y} r="13" className="f-text" /><circle cx="32" cy={y} r="5" className="f-surface" /></g>)}
    </K>
  </Svg>
}

function Verify() {
  const pts = [[70, 330], [210, 190], [360, 270], [510, 110]]
  const d = 'M70 330L210 190L360 270L510 110'
  const icon = [
    <g key="0"><circle r="16" className="s-text" /><path d="M-16 0h32M0 -16c-9 10 -9 22 0 32M0 -16c9 10 9 22 0 32" className="s-text" /></g>,
    <g key="1"><rect x="-18" y="-14" width="36" height="28" rx="5" className="s-text" /><path d="M-18 -5h36" className="s-text" /></g>,
    <g key="2"><rect x="-17" y="-16" width="34" height="13" rx="4" className="s-text" /><rect x="-17" y="3" width="34" height="13" rx="4" className="s-text" /><path d="M-10 -9.500h.1M-10 9.500h.1" className="s-text" /></g>,
    <g key="3"><ellipse cy="-12" rx="16" ry="6" className="s-text" /><path d="M-16 -12v24c0 8 32 8 32 0v-24M-16 0c0 8 32 8 32 0" className="s-text" /></g>,
  ]
  return <Svg>
    <path d={d} className="ln dashed" />
    <K a={.1} b={.68} kind="draw"><path d={d} pathLength={1} className="s-bad thick" /></K>
    <K a={.62} b={.7}><Packet d={d} bad dur={3} /><Packet d={d} bad dur={3} delay={1.5} /></K>
    {pts.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}>
      <rect x="-38" y="-38" width="76" height="76" rx="20" className="sf solid" />
      <K a={.08 + i * .19} b={.14 + i * .19}><rect x="-38" y="-38" width="76" height="76" rx="20" className="s-bad thick" /></K>
      {icon[i]}
    </g>)}
    <K a={.68} b={.78} kind="pop"><circle cx="510" cy="110" r="66" className="s-bad ripple" /></K>
    {[0, 1, 2, 3, 4].map(i => <g key={i}>
      <rect x={60 + i * 74} y="398" width="64" height="12" rx="6" className="f-dim" />
      <K a={.66 + i * .05} b={.72 + i * .05} kind="grow"><rect x={60 + i * 74} y="398" width="64" height="12" rx="6" className={i < 2 ? 'f-soft' : 'f-bad'} /></K>
    </g>)}
    <K a={.9} b={1} kind="pop"><Check x={510} y={404} r={24} /></K>
  </Svg>
}

function Code({ y, bars, cls = 'f-dim' }: { y: number; bars: number[]; cls?: string }) {
  const starts = bars.map((_, i) => 100 + bars.slice(0, i).reduce((n, w) => n + w + 12, 0))
  return <>{bars.map((w, i) => <rect key={i} x={starts[i]} y={y} width={w} height="12" rx="6" className={cls} />)}</>
}
function Fix() {
  return <Svg>
    <rect x="30" y="36" width="470" height="350" rx="20" className="sf" />
    <path d="M30 80H500" className="ln" /><circle cx="54" cy="58" r="6" className="f-dim" /><circle cx="74" cy="58" r="6" className="f-dim" /><circle cx="94" cy="58" r="6" className="f-dim" />
    <Code y={108} bars={[70, 120, 46]} /><Code y={146} bars={[40, 160]} />
    <K a={.3} b={.5} kind="out">
      <K a={.05} b={.2}><rect x="44" y="172" width="442" height="36" rx="9" className="f-badsoft" /></K>
      <Code y={184} bars={[90, 60, 130]} cls="f-bad" />
      <K a={.15} b={.32} kind="draw"><path d="M92 190H416" pathLength={1} className="s-text" /></K>
    </K>
    <K a={.42} b={.62} kind="grow"><rect x="44" y="172" width="442" height="36" rx="9" className="f-soft" /></K>
    <K a={.52} b={.72} kind="grow"><Code y={184} bars={[90, 110, 50, 74]} cls="f-tone" /></K>
    <path d="M66 190h12" className="s-dim" />
    <Code y={222} bars={[54, 88, 100]} /><Code y={260} bars={[130, 40]} /><Code y={298} bars={[76, 60, 90]} /><Code y={336} bars={[34, 110]} />
    <K a={.6} b={.75} dy={40}>
      <g transform="translate(486 318)">
        <K a={.76} b={.88} kind="move" dy={20}><path d="M-28 -34v-24a28 28 0 0 1 56 0v24" className="s-text heavy" /></K>
        <rect x="-50" y="-16" width="100" height="84" rx="20" className="f-text" />
        <K a={.88} b={1} kind="pop"><Check x={0} y={26} r={24} /></K>
      </g>
    </K>
  </Svg>
}
export const STEP_SCENES: ReactNode[] = [<Access key="a" />, <Examine key="b" />, <Verify key="c" />, <Fix key="d" />]

/* ---------- Prüfumfang ---------- */
function Deps() {
  const kids = [[120, 170], [300, 170], [480, 170]]
  const leaves = [[60, 300], [180, 300], [300, 300], [420, 300], [540, 300]]
  const edge = (x: number, y: number, X: number, Y: number) => `M${x} ${y}C${x} ${(y + Y) / 2} ${X} ${(y + Y) / 2} ${X} ${Y}`
  const edges = [edge(300, 60, 120, 170), edge(300, 60, 300, 170), edge(300, 60, 480, 170), edge(120, 170, 60, 300), edge(120, 170, 180, 300), edge(300, 170, 300, 300), edge(480, 170, 420, 300), edge(480, 170, 540, 300)]
  return <Svg box="0 0 600 360">
    {edges.map((d, i) => <K key={i} a={i * .05} b={.2 + i * .05} kind="draw"><path d={d} pathLength={1} className="s-dim" /></K>)}
    <K a={.6} b={.85} kind="draw"><path d="M420 300C420 235 480 235 480 170C480 115 300 115 300 60" pathLength={1} className="s-bad thick" /></K>
    {[[300, 60], ...kids, ...leaves].map(([x, y], i) => <K key={i} a={i * .05} b={.12 + i * .05} kind="pop"><rect x={x - 28} y={y - 22} width="56" height="44" rx="12" className="sf solid" /><path d={`M${x - 11} ${y}h22`} className={i ? 's-dim' : 's-tone'} /></K>)}
    <K a={.5} b={.62} kind="pop"><g className="beat"><rect x="392" y="278" width="56" height="44" rx="12" className="f-bad" /><path d="M420 290v10M420 308v.1" className="s-ink" /></g></K>
  </Svg>
}
function Roles() {
  return <Svg box="0 0 600 360">
    {[0, 1, 2].map(r => <g key={r}>
      <K a={r * .1} b={.2 + r * .1} dx={-30}><circle cx="70" cy={72 + r * 104} r="12" className="s-tone" /><path d={`M46 ${110 + r * 104}c0 -26 48 -26 48 0`} className="s-tone" /></K>
      {[0, 1, 2, 3].map(c => {
        const ok = c <= 3 - r - (r ? 1 : 0), leak = r === 2 && c === 3
        return <g key={c}><rect x={150 + c * 106} y={48 + r * 104} width="84" height="60" rx="16" className="sf" />
          <K a={.2 + (r * 4 + c) * .04} b={.3 + (r * 4 + c) * .04} kind="pop">{leak ? <g className="beat"><Cross x={192 + c * 106} y={78 + r * 104} r={20} /></g> : ok ? <Check x={192 + c * 106} y={78 + r * 104} r={17} /> : <path d={`M${182 + c * 106} ${78 + r * 104}h20`} className="s-dim" />}</K>
          {leak && <K a={.8} b={.95}><rect x={150 + c * 106} y={48 + r * 104} width="84" height="60" rx="16" className="s-bad thick" /></K>}
        </g>
      })}
    </g>)}
  </Svg>
}
function Gates() {
  const ok = 'M40 110H560', no = 'M40 250H356'
  return <Svg box="0 0 600 360">
    <path d={ok} className="ln" /><path d="M40 250H560" className="ln dashed" />
    <K a={.05} b={.7} kind="draw"><path d={ok} pathLength={1} className="s-tone thick" /></K>
    <K a={.1} b={.6} kind="draw"><path d={no} pathLength={1} className="s-bad thick" /></K>
    {[0, .8, 1.6].map(d => <Packet key={d} d={ok} delay={d} />)}
    <Packet d={no} bad dur={1.8} /><Packet d={no} bad dur={1.8} delay={.9} />
    {[150, 270, 390].map((x, i) => <K key={x} a={i * .12} b={.2 + i * .12} dy={-40}><rect x={x - 15} y="40" width="30" height="280" rx="15" className="sf solid" /><circle cx={x} cy="110" r="7" className="f-tone" /><circle cx={x} cy="250" r="7" className={i === 2 ? 'f-bad' : 'f-tone'} /></K>)}
    <K a={.6} b={.75} kind="pop"><Cross x={390} y={250} r={26} /></K><K a={.7} b={.85} kind="pop"><Check x={550} y={110} r={24} /></K>
  </Svg>
}
function Leak() {
  const outs = [[500, 60], [530, 180], [500, 300]]
  const p = (x: number, y: number) => `M180 180C330 180 330 ${y} ${x} ${y}`
  return <Svg box="0 0 600 360">
    <rect x="96" y="46" width="146" height="268" rx="28" className="sf" /><path d="M150 66h38" className="s-dim" />
    {outs.map(([x, y], i) => <g key={i}><K a={i * .12} b={.4 + i * .12} kind="draw"><path d={p(x, y)} pathLength={1} className={i === 1 ? 's-bad thick' : 's-tone'} /></K>
      <Packet d={p(x, y)} bad={i === 1} delay={i * .7} /><Packet d={p(x, y)} bad={i === 1} delay={i * .7 + 1.2} />
      <K a={.25 + i * .12} b={.42 + i * .12} kind="pop"><circle cx={x} cy={y} r="36" className="sf solid" /><path d={`M${x - 14} ${y + 8}a9 9 0 0 1 2 -17a13 13 0 0 1 24 3a7 7 0 0 1 2 14z`} className={i === 1 ? 's-bad' : 's-tone'} /></K></g>)}
    <K a={.1} b={.3} kind="pop"><circle cx="170" cy="180" r="42" className="f-text" /><g transform="translate(156 180)"><circle r="10" className="s-surface" /><path d="M10 0h30M32 0v9M40 0v9" className="s-surface" /></g></K>
  </Svg>
}
function Switches() {
  return <Svg box="0 0 600 360">
    {[190, 130, 220, 160].map((w, i) => {
      const y = 30 + i * 80, a = .15 + i * .18
      return <g key={i}><rect x="60" y={y} width="480" height="62" rx="18" className="sf" /><rect x="88" y={y + 25} width={w} height="12" rx="6" className="f-dim" />
        <rect x="440" y={y + 13} width="72" height="36" rx="18" className="f-bad" />
        <K a={a} b={a + .14}><rect x="440" y={y + 13} width="72" height="36" rx="18" className="f-tone" /></K>
        <K a={a} b={a + .14} kind="move" dx={36}><circle cx="458" cy={y + 31} r="13" className="f-surface" /></K></g>
    })}
  </Svg>
}
export const SCOPE_SCENES: ReactNode[] = [<Deps key="a" />, <Roles key="b" />, <Gates key="c" />, <Leak key="d" />, <Switches key="e" />]

/* ---------- Sicherheitsfreigabe: der Agent bekommt seinen Ausweis ---------- */
// Agent als Rechenkern: segmentierter Orbit, Knotengeflecht, aktiver Kern. v gibt jedem Agenten eine eigene Struktur.
const Agent = ({ x, y, k = 1, v = 3, cls = 's-tone' }: { x: number; y: number; k?: number; v?: number; cls?: string }) => {
  const n = 3 + (v % 4), w = Math.max(1.5, 2.4 / k)
  const p = Array.from({ length: n }, (_, i) => { const r = (i / n) * Math.PI * 2 - Math.PI / 2; return [Math.cos(r) * 31, Math.sin(r) * 31] })
  return <g transform={`translate(${x} ${y}) scale(${k})`}>
    <circle r="50" className={`${cls} spin`} pathLength={100} style={{ strokeWidth: w, strokeDasharray: '30 6 4 6 22 6 20 6' }} />
    <circle r="41" className="s-dim spin" pathLength={100} style={{ strokeWidth: w * .7, strokeDasharray: '1 3', animationDirection: 'reverse', animationDuration: '30s' }} />
    <path d={`M${p.map(q => q.join(' ')).join('L')}Z${p.map(q => `M0 0L${q.join(' ')}`).join('')}`} className="s-text" style={{ strokeWidth: w * .8 }} />
    {p.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="5.5" className="f-text twinkle" style={{ animationDelay: `${-i * .7}s` }} />)}
    <circle r="11" className="f-tone beat" />
  </g>
}
const AGENTS = [[58, 80], [36, 220], [58, 360], [542, 80], [564, 220], [542, 360]]
export const ClearanceScene = () => <Svg>
  {AGENTS.map(([x, y], i) => {
    const d = `M${x} ${y}C${x < 300 ? 150 : 450} ${y} ${x < 300 ? 130 : 470} 220 ${x < 300 ? 190 : 410} 220`
    return <g key={i}>
      <K a={.6 + i * .03} b={.78 + i * .03} kind="draw"><path d={d} pathLength={1} className="s-tone" /></K>
      <K a={.86} b={.95}><Packet d={d} delay={i * .5} /><Packet d={d} delay={i * .5 + 1.2} /></K>
      <K a={.05 + i * .04} b={.2 + i * .04} kind="pop"><rect x={x - 32} y={y - 32} width="64" height="64" rx="18" className="sf solid" /><Agent x={x} y={y} k={.5} v={i} /></K>
    </g>
  })}
  <K a={0} b={.22} kind="in" dy={-120}>
    <path d="M280 -60L300 62L320 -60" className="s-tone thick" />
    <rect x="190" y="62" width="220" height="308" rx="26" className="sf solid" /><rect x="272" y="78" width="56" height="12" rx="6" className="f-dim" />
    <Agent x={300} y={180} k={1.4} />
    <rect x="222" y="272" width="156" height="14" rx="7" className="f-dim" /><rect x="222" y="300" width="104" height="12" rx="6" className="f-dim" /><rect x="222" y="326" width="66" height="12" rx="6" className="f-dim" />
  </K>
  <K a={.58} b={.64} kind="out"><K a={.2} b={.26}><K a={.24} b={.56} kind="move" dy={270}><path d="M176 84H424" className="s-tone thick" /></K></K></K>
  <K a={.56} b={.7}><rect x="190" y="62" width="220" height="308" rx="26" className="s-tone thick" /></K>
  <K a={.58} b={.7} kind="pop"><Check x={398} y={352} r={38} /></K>
</Svg>

/* ---------- Das bekommen Sie: ein Bericht füllt sich ---------- */
const Ink = ({ x, y, w, h = 9 }: { x: number; y: number; w: number; h?: number }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} className="p-ink" />
export const ReportScene = () => <Svg box="0 0 560 660">
  <rect x="72" y="30" width="430" height="606" rx="16" className="p-back" transform="rotate(4 280 330)" />
  <rect x="66" y="26" width="430" height="606" rx="16" className="p-back" transform="rotate(-3 280 330)" />
  <rect x="62" y="22" width="436" height="614" rx="16" className="p-paper" />
  <g transform="translate(106 66)">{[0, 45, 90, 135].map(r => <path key={r} d="M0 -15V15" className="p-green" transform={`rotate(${r})`} />)}</g>
  <Ink x={136} y={54} w={150} h={12} /><Ink x={136} y={74} w={90} /><path d="M92 104H468" className="p-line" />
  {[72, 48, 84, 60, 78].map((h, i) => <g key={i}><rect x={98 + i * 76} y="122" width="58" height="88" rx="8" className="p-soft" />
    <K a={.02 + i * .025} b={.1 + i * .025} kind="rise"><rect x={98 + i * 76} y={210 - h} width="58" height={h} rx="8" className="p-fill" /></K></g>)}
  <path d="M110 288L220 250L330 296L440 256" className="p-line" />
  <K a={.21} b={.34} kind="draw"><path d="M110 288L220 250L330 296L440 256" pathLength={1} className="p-red" /></K>
  {[[110, 288], [220, 250], [330, 296], [440, 256]].map(([x, y], i) => <K key={i} a={.2 + i * .04} b={.25 + i * .04} kind="pop"><circle cx={x} cy={y} r={i === 3 ? 17 : 11} className="p-redfill" /></K>)}
  <K a={.33} b={.38}><circle cx="440" cy="256" r="26" className="p-red ripple" /></K>
  <K a={.41} b={.47} dx={-40}><rect x="92" y="332" width="376" height="34" rx="8" className="p-redsoft" /><rect x="112" y="344" width="210" height="10" rx="5" className="p-redfill" /></K>
  <K a={.46} b={.52} kind="draw"><path d="M106 349H336" pathLength={1} className="p-strike" /></K>
  <K a={.5} b={.58} kind="grow"><rect x="92" y="374" width="376" height="34" rx="8" className="p-soft" /><rect x="112" y="386" width="270" height="10" rx="5" className="p-fill" /></K>
  {[150, 280, 410].map((x, i) => <g key={x}><circle cx={x} cy="472" r="34" className="p-line" />
    <K a={.61 + i * .05} b={.68 + i * .05} kind="draw"><circle cx={x} cy="472" r="34" pathLength={1} className="p-green" /></K>
    <K a={.66 + i * .05} b={.71 + i * .05} kind="pop"><path d={`M${x - 13} 472l9 10l18 -21`} className="p-green" /></K></g>)}
  <Ink x={96} y={546} w={170} /><Ink x={96} y={566} w={130} /><Ink x={96} y={586} w={150} />
  {/* Stempel: Standort Graz */}
  <K a={.82} b={.93} kind="stamp"><g transform="rotate(-10 402 566)"><circle cx="402" cy="566" r="60" className="p-green" /><circle cx="402" cy="566" r="50" className="p-green thin" /><path d="M402 596c-15 -18 -22 -28 -22 -38a22 22 0 0 1 44 0c0 10 -7 20 -22 38z" className="p-fill" /><circle cx="402" cy="557" r="8" className="p-paper" /></g></K>
</Svg>

/* ---------- Breite Szenen über Domain-Test, Lab und Kontakt ---------- */
const W = '0 0 900 230'
const Glyph = ({ i }: { i: number }) => [
  <path key="0" d="M-18 -12h36v24h-36zM-18 -12l18 14l18 -14" className="s-text" />,
  <path key="1" d="M-13 -2h26v18h-26zM-8 -2v-7a8 8 0 0 1 16 0v7" className="s-text" />,
  <g key="2"><rect x="-17" y="-15" width="34" height="13" rx="4" className="s-text" /><rect x="-17" y="4" width="34" height="13" rx="4" className="s-text" /></g>,
  <path key="3" d="M-8 -12l-12 12l12 12M8 -12l12 12l-12 12" className="s-text" />,
][i]
export const ProbeScene = () => <Svg box="0 0 320 480">
  {[60, 180, 300, 420].map((y, i) => {
    const d = `M0 240C120 240 90 ${y} 214 ${y}`, bad = i === 2
    return <g key={y}><path d={d} className="ln dashed" /><K a={.25 + i * .09} b={.5 + i * .09} kind="draw"><path d={d} pathLength={1} className={bad ? 's-bad thick' : 's-tone thick'} /></K>
      <Packet d={d} bad={bad} delay={i * .55} /><Packet d={d} bad={bad} delay={i * .55 + 1.2} />
      <K a={.42 + i * .09} b={.58 + i * .09} kind="pop"><rect x="214" y={y - 42} width="84" height="84" rx="24" className="sf solid" /><g transform={`translate(256 ${y}) scale(1.15)`}><Glyph i={i} /></g></K>
      <K a={.6 + i * .09} b={.7 + i * .09} kind="pop">{bad ? <Cross x={296} y={y - 38} r={16} /> : <Check x={296} y={y - 38} r={16} />}</K></g>
  })}
</Svg>
// Handy: die Fühler laufen vom Formular nach unten.
export const ProbeSceneDown = () => <Svg box="0 0 400 190">
  {[50, 150, 250, 350].map((x, i) => {
    const d = `M200 0C200 70 ${x} 30 ${x} 100`, bad = i === 2
    return <g key={x}><path d={d} className="ln dashed" /><K a={.1 + i * .09} b={.4 + i * .09} kind="draw"><path d={d} pathLength={1} className={bad ? 's-bad thick' : 's-tone thick'} /></K>
      <Packet d={d} bad={bad} delay={i * .55} /><Packet d={d} bad={bad} delay={i * .55 + 1.2} />
      <K a={.3 + i * .09} b={.5 + i * .09} kind="pop"><rect x={x - 38} y="100" width="76" height="76" rx="22" className="sf solid" /><g transform={`translate(${x} 138) scale(1.1)`}><Glyph i={i} /></g></K>
      <K a={.5 + i * .09} b={.62 + i * .09} kind="pop">{bad ? <Cross x={x + 34} y={104} r={15} /> : <Check x={x + 34} y={104} r={15} />}</K></g>
  })}
</Svg>
const LabScene = () => <Svg box={W}>
  <path d="M300 74C400 14 500 14 600 74M600 156C500 216 400 216 300 156" className="ln" />
  <K a={.35} b={.7} kind="draw"><path d="M300 74C400 14 500 14 600 74" pathLength={1} className="s-tone thick" /></K><K a={.45} b={.8} kind="draw"><path d="M600 156C500 216 400 216 300 156" pathLength={1} className="s-tone thick" /></K>
  {[0, 1.2].map(d => <g key={d}><Packet d="M300 74C400 14 500 14 600 74" delay={d} /><Packet d="M600 156C500 216 400 216 300 156" delay={d} /></g>)}
  <K a={0} b={.35} dx={-120}><circle cx="220" cy="115" r="98" className="sf solid" /><g transform="translate(220 115)">{[0, 60, 120].map(r => <ellipse key={r} rx="70" ry="26" className="s-tone" transform={`rotate(${r})`} />)}<circle r="10" className="f-text beat" /></g></K>
  <K a={0} b={.35} dx={120}><circle cx="680" cy="115" r="98" className="sf solid" /></K>
  {[[640, 128], [684, 128], [662, 84]].map(([x, y], i) => <K key={i} a={.3 + i * .12} b={.42 + i * .12} dy={-70}><rect x={x} y={y} width="38" height="38" rx="9" className={i === 2 ? 'f-tone' : 'f-text'} /></K>)}
</Svg>
const ContactScene = () => <Svg box={W}>
  <path d="M170 92C280 22 340 22 392 78M508 78C560 22 620 22 730 92M730 150C560 232 340 232 170 150" className="ln dashed" />
  <K a={.15} b={.38} kind="draw"><path d="M170 92C280 22 340 22 392 78" pathLength={1} className="s-tone thick" /></K><K a={.5} b={.66} kind="draw"><path d="M508 78C560 22 620 22 730 92" pathLength={1} className="s-tone thick" /></K><K a={.7} b={.95} kind="draw"><path d="M730 150C560 232 340 232 170 150" pathLength={1} className="s-tone thick" /></K>
  <Packet d="M170 92C280 22 340 22 392 78" /><Packet d="M508 78C560 22 620 22 730 92" delay={.8} /><Packet d="M730 150C560 232 340 232 170 150" dur={3} />
  <K a={0} b={.2} kind="pop"><rect x="54" y="70" width="132" height="92" rx="18" className="sf solid" /><path d="M64 84L120 126L176 84" className="s-text thick" /></K>
  <circle cx="450" cy="112" r="62" className="sf solid" /><K a={.3} b={.62} kind="draw"><circle cx="450" cy="112" r="62" pathLength={1} className="s-tone heavy" transform="rotate(-90 450 112)" /></K>
  <path d="M450 112V74M450 112L476 128" className="s-text thick" />
  <K a={.1} b={.3} kind="pop"><circle cx="784" cy="116" r="66" className="sf solid" /><circle cx="784" cy="96" r="20" className="s-text thick" /><path d="M748 152c0 -40 72 -40 72 0" className="s-text thick" /></K>
  <K a={.88} b={1} kind="pop"><Check x={184} y={72} r={24} /></K>
</Svg>
export const STRIPS = { lab: <LabScene />, contact: <ContactScene /> }

/* ---------- Lab: ein Bild je Absatz ---------- */
const ring = (n: number, r: number) => Array.from({ length: n }, (_, i) => { const w = (i / n) * Math.PI * 2; return [300 + Math.cos(w) * r, 220 + Math.sin(w) * r] })
const R1 = ring(6, 88), R2 = ring(12, 186)
// Aus einem Kern wächst Ring um Ring ein Gefüge.
const Emergence = () => <Svg><g className="spin" style={{ transformOrigin: '300px 220px', animationDuration: '70s' }}>
  {R1.map(([x, y], i) => <g key={i}><K a={.08 + i * .03} b={.24 + i * .03} kind="draw"><path d={`M300 220L${x} ${y}`} pathLength={1} className="s-tone thick" /></K>
    <K a={.3 + i * .02} b={.42 + i * .02} kind="draw"><path d={`M${x} ${y}L${R1[(i + 1) % 6].join(' ')}`} pathLength={1} className="s-tone" /></K>
    {[0, 1, 11].map(o => <K key={o} a={.42 + i * .04} b={.6 + i * .04} kind="draw"><path d={`M${x} ${y}L${R2[(i * 2 + o) % 12].join(' ')}`} pathLength={1} className="s-dim" /></K>)}
    <K a={.2 + i * .03} b={.3 + i * .03} kind="pop"><circle cx={x} cy={y} r="17" className="f-tone" /></K></g>)}
  {R2.map(([x, y], i) => <g key={i}><K a={.6 + i * .02} b={.78 + i * .02} kind="draw"><path d={`M${x} ${y}L${R2[(i + 1) % 12].join(' ')}`} pathLength={1} className="s-tone" /></K>
    <K a={.52 + i * .02} b={.62 + i * .02} kind="pop"><circle cx={x} cy={y} r={i % 3 ? 9 : 14} className={i % 3 ? 'f-text' : 'f-tone'} /></K></g>)}
</g><circle cx="300" cy="220" r="52" className="s-tone ripple" /><circle cx="300" cy="220" r="30" className="f-text beat" /></Svg>

const wave = (s: number) => 'M' + Array.from({ length: 81 }, (_, i) => { const x = 110 + i * 5.6, u = i / 80; return `${x.toFixed(1)} ${(220 + s * 120 * (1 - u) ** 1.6 + Math.sin(u * 30 + (s > 0 ? 2.4 * (1 - u) : 0)) * (22 + 34 * u)).toFixed(1)}` }).join('L')
// Mensch und KI: zwei Linien, die über die Jahre in ein gemeinsames Muster finden.
const Patterns = () => <Svg>
  <path d="M110 404H558" className="ln" />{[0, 1, 2, 3].map(i => <path key={i} d={`M${110 + i * 149.3} 394v20`} className="s-dim" />)}
  <K a={.05} b={.9} kind="draw"><path d="M110 404H558" pathLength={1} className="s-tone thick" /></K>
  <K a={.08} b={.88} kind="draw"><path d={wave(-1)} pathLength={1} className="s-text thick" /></K><K a={.08} b={.88} kind="draw"><path d={wave(1)} pathLength={1} className="s-tone thick" /></K>
  <K a={0} b={.12} kind="pop"><circle cx="58" cy="100" r="42" className="sf solid" /><circle cx="58" cy="88" r="12" className="s-text" /><path d="M36 122c0 -24 44 -24 44 0" className="s-text" /></K>
  <K a={.04} b={.16} kind="pop"><circle cx="58" cy="340" r="42" className="sf solid" /><Agent x={58} y={340} k={.66} /></K>
  {[400, 470, 540].map((x, i) => <K key={x} a={.66 + i * .1} b={.76 + i * .1} kind="pop"><rect x={x - 27} y="136" width="54" height="168" rx="16" className="s-tone" /></K>)}
</Svg>

// Vier Systeme stapeln sich, Agenten docken an.
const Stack = () => <Svg>
  {['KERNEL', 'ERIS', 'SELFGRAPH', "Laura's Agents"].map((name, i) => { const y = 336 - i * 72; return <K key={name} a={.04 + i * .15} b={.22 + i * .15} dy={-150}>
    <path d={`M60 ${y}L220 ${y + 62}L380 ${y}V${y + 26}L220 ${y + 88}L60 ${y + 26}Z`} className={i === 3 ? 'f-soft' : 'sf solid'} /><path d={`M220 ${y - 62}L380 ${y}L220 ${y + 62}L60 ${y}Z`} className={i === 3 ? 'f-tone' : 'sf solid'} /><path d={`M60 ${y}L220 ${y + 62}L380 ${y}`} className="s-tone" />
    <path d={`M386 ${y + 12}H424`} className="s-dim" /><text x="436" y={y + 19} className="f-text" style={{ font: '700 21px inherit', fontSize: 21, fontWeight: 700 }}>{name}</text></K> })}
  {[[80, 40], [220, 20], [360, 40]].map(([x, y], i) => <g key={x}><K a={.7 + i * .06} b={.82 + i * .06} kind="draw"><path d={`M${x} ${y + 22}L220 108`} pathLength={1} className="s-tone" /></K><Packet d={`M${x} ${y + 22}L220 108`} delay={i * .7} /><K a={.66 + i * .06} b={.78 + i * .06} kind="pop"><rect x={x - 28} y={y - 30} width="56" height="56" rx="16" className="sf solid" /><Agent x={x} y={y - 2} k={.44} v={i} /></K></g>)}
</Svg>
export const LAB_SCENES: ReactNode[] = [<LabScene key="0" />, <Emergence key="1" />, <Patterns key="2" />, <Stack key="3" />]
