/* eslint-disable react-refresh/only-export-components */
// Gezeichnete Szenen als feine technische Diagramme. Der Fortschritt --t (0..1) kommt vom Scrollen (hooks/useScrub),
// jedes Teil (K) hat darin sein eigenes Zeitfenster a..b. Farbe trägt Bedeutung: Akzent = Signal, Rot = der eine Fund.
// Alle Werte sind Illustration aus einer festen Zufallsfolge, keine Messdaten.
import type { CSSProperties, ReactNode } from 'react'

type Kind = 'in' | 'out' | 'draw' | 'move' | 'grow' | 'pop' | 'rise' | 'stamp'
function K({ a, b, kind = 'in', dx = 0, dy = 0, children }: { a: number; b: number; kind?: Kind; dx?: number; dy?: number; children: ReactNode }) {
  return <g className={`k k-${kind}`} style={{ '--a': a, '--b': b, '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties}>{children}</g>
}
const Svg = ({ children, box = '0 0 600 440' }: { children: ReactNode; box?: string }) =>
  <svg className="scene" viewBox={box} aria-hidden="true">{children}</svg>
const rand = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s) }
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const f1 = (n: number) => n.toFixed(1)
const line = (p: number[][]) => 'M' + p.map(q => q.map(f1).join(' ')).join('L')
// Weiche Verbindung, waagrecht oder senkrecht geführt.
const flow = (x: number, y: number, X: number, Y: number) => `M${f1(x)} ${f1(y)}C${f1((x + X) / 2)} ${f1(y)} ${f1((x + X) / 2)} ${f1(Y)} ${f1(X)} ${f1(Y)}`
const drop = (x: number, y: number, X: number, Y: number) => `M${f1(x)} ${f1(y)}C${f1(x)} ${f1((y + Y) / 2)} ${f1(X)} ${f1((y + Y) / 2)} ${f1(X)} ${f1(Y)}`
const polar = (cx: number, cy: number, r: number, w: number, sx = 1) => [cx + Math.cos(w) * r * sx, cy + Math.sin(w) * r]
const radial = (cx: number, cy: number, n: number, r0: number, r1: (i: number) => number) =>
  seq(n).map(i => { const w = i / n * Math.PI * 2; return line([polar(cx, cy, r0, w), polar(cx, cy, r1(i), w)]) }).join('')
const sunflower = (cx: number, cy: number, n: number, k: number) => seq(n).map(i => polar(cx, cy, k * Math.sqrt(i + .5), i * 2.39996))
const Dots = ({ p, r = 2, cls = 'f-text' }: { p: number[][]; r?: number; cls?: string }) => <>{p.map(([x, y], i) => <circle key={i} cx={f1(x)} cy={f1(y)} r={r} className={cls} />)}</>
const Draw = ({ d, cls }: { d: string; cls: string }) => <path d={d} pathLength={1} className={cls} />
const T = ({ x, y, end, children }: { x: number; y: number; end?: boolean; children: ReactNode }) => <text x={x} y={y} className="lb" textAnchor={end ? 'end' : 'start'}>{children}</text>

const Check = ({ x, y, r = 9 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} className="s-tone f-ground" /><path d={`M${-r * .42} 0l${r * .3} ${r * .34}l${r * .56} ${-r * .66}`} className="s-tone" /></g>
)
const Cross = ({ x, y, r = 9 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} className="s-bad f-ground" /><path d={`M${-r * .34} ${-r * .34}L${r * .34} ${r * .34}M${r * .34} ${-r * .34}L${-r * .34} ${r * .34}`} className="s-bad" /></g>
)
// Messpunkt mit Fadenkreuz: markiert den einen Fund.
const Target = ({ x, y, r = 11 }: { x: number; y: number; r?: number }) =>
  <g transform={`translate(${f1(x)} ${f1(y)})`}><circle r={r} className="s-bad" /><circle r="2.6" className="f-bad" /><path d={`M${-r - 7} 0h7M${r} 0h7M0 ${-r - 7}v7M0 ${r}v7`} className="s-bad" /></g>
// Fahrendes Paket: läuft als Schleife einen Pfad entlang.
const Packet = ({ d, delay = 0, dur = 3.4, bad }: { d: string; delay?: number; dur?: number; bad?: boolean }) =>
  <circle r="2.6" className={`packet ${bad ? 'f-bad' : 'f-tone'}`} style={{ offsetPath: `path('${d}')`, animationDuration: `${dur}s`, animationDelay: `${-delay}s` } as CSSProperties} />

/* ---------- Ablauf ---------- */
// Dateibaum, gebündelt durch einen Lesezugang, daraus entsteht der Fingerabdruck der Codebasis.
const TREE = [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 2, 2, 0, 1, 1]
function Access() {
  const rows = TREE.map((depth, i) => ({ x: 26 + depth * 18, y: 52 + i * 24, w: 44 + rand(i + 2) * 74 }))
  return <Svg>
    <K a={0} b={.2}><path d={rows.map(({ x, y }, i) => { if (!TREE[i]) return ''; let j = i - 1; while (TREE[j] >= TREE[i]) j--; return `M${x - 12} ${rows[j].y + 6}V${y}H${x - 4}` }).join('')} className="ln" /></K>
    {rows.map(({ x, y, w }, i) => <K key={i} a={i * .012} b={.12 + i * .012} dx={-16}>
      <rect x={x} y={y - 4} width="7" height="8" rx="1.5" className={TREE[i + 1] > TREE[i] ? 's-text' : 's-dim'} /><path d={`M${x + 15} ${y}h${f1(w)}`} className="bar" /></K>)}
    <K a={.2} b={.56} kind="draw">{rows.map(({ x, y, w }, i) => <Draw key={i} d={flow(x + w + 22, y, 330, 220 + (i - 7) * 2.2)} cls={i % 4 === 1 ? 's-tone' : 's-dim'} />)}</K>
    <K a={.44} b={.56}><path d="M330 188V252M336 188V252" className="s-text" /><rect x="323" y="164" width="20" height="15" rx="2.500" className="s-tone f-ground" /><path d="M327 164v-5a6 6 0 0 1 12 0v5M333 170v3" className="s-tone" /><T x={350} y={176}>read-only</T></K>
    <K a={.5} b={.72} kind="draw">{seq(9).map(i => <Draw key={i} d={flow(336, 220 + (i - 4) * 3.4, 410, 220 + (i - 4) * 11)} cls="s-tone" />)}</K>
    <K a={.7} b={.78}>{[1, 5, 9].map((i, n) => <Packet key={i} d={flow(rows[i].x + rows[i].w + 22, rows[i].y, 330, 220 + (i - 7) * 2.2)} delay={n * 1.1} />)}</K>
    <K a={.6} b={.8}><circle cx="484" cy="220" r="58" className="ln" /><circle cx="484" cy="220" r="104" className="ln dashed" /><Dots p={sunflower(484, 220, 90, 5.2)} r={1.3} /></K>
    {seq(6).map(q => <K key={q} a={.64 + q * .05} b={.74 + q * .05}><path d={seq(20).map(i => { const n = q * 20 + i, w = n / 120 * Math.PI * 2; return line([polar(484, 220, 63, w), polar(484, 220, 67 + rand(n) ** 2 * 34, w)]) }).join('')} className={q === 1 ? 's-tone' : 's-text'} /></K>)}
  </Svg>
}

// Prüffeld als Heatmap mit Randverteilungen.
const COLS = 30, ROWS = 17
const heat = (c: number, r: number) => Math.min(1, Math.max(0, .34 + .3 * Math.sin(c * .33 + r * .21) * Math.cos(r * .42 - c * .1) + (rand(c * 31 + r * 7) - .5) * .5))
const HITS = [[7, 4], [15, 11], [22, 6]]
function Examine() {
  const x0 = 14, y0 = 112, p = 17
  const cs = seq(COLS).map(c => seq(ROWS).reduce((n, r) => n + heat(c, r), 0) / ROWS), rs = seq(ROWS).map(r => seq(COLS).reduce((n, c) => n + heat(c, r), 0) / COLS)
  return <Svg>
    <path d={`M${x0} 104H${x0 + COLS * p}M${x0 + COLS * p + 8} ${y0}V${y0 + ROWS * p}`} className="ln" />
    <path d={seq(7).map(i => `M${x0 + i * 85} ${y0 + ROWS * p + 6}v6`).join('') + seq(5).map(i => `M${x0 - 5} ${y0 + i * 72}h-6`).join('')} className="s-dim" />
    {seq(COLS).map(c => <K key={c} a={c / COLS * .8} b={c / COLS * .8 + .06}>
      {[1, 2, 3, 4].map(l => <path key={l} className={l === 4 ? 'f-tone' : 'f-text'} opacity={[.07, .17, .36, .9][l - 1]}
        d={seq(ROWS).filter(r => Math.min(4, 1 + Math.floor(heat(c, r) * 4.6)) === l).map(r => `M${x0 + c * p} ${y0 + r * p}h14v14h-14z`).join('')} />)}
      <path d={`M${x0 + c * p + 3} 104v${f1(-(cs[c] - .15) * 190)}h8V104`} className="s-text f-faint" />
    </K>)}
    <K a={.72} b={.92} kind="grow">{<path d={rs.map((v, r) => `M${x0 + COLS * p + 8} ${y0 + r * p + 3}h${f1((v - .15) * 170)}v8h${f1(-(v - .15) * 170)}`).join('')} className="s-text f-faint" />}</K>
    {HITS.map(([c, r]) => <K key={c} a={c / COLS * .8 + .06} b={c / COLS * .8 + .14}><path d={`M${x0 + c * p + 7} 104V${y0 + r * p - 5}M${x0 + c * p + 19} ${y0 + r * p + 7}H${x0 + COLS * p + 8}`} className="s-bad dashed" /><rect x={x0 + c * p - 4} y={y0 + r * p - 4} width="22" height="22" className="s-bad" /><rect x={x0 + c * p} y={y0 + r * p} width="14" height="14" className="f-bad" /></K>)}
    <K a={0} b={.86} kind="move" dx={COLS * p}><path d={`M${x0} 20V${y0 + ROWS * p + 12}M${x0 - 4} 20h8`} className="s-tone" /></K>
  </Svg>
}

// Angriffsgraph, darunter die Einordnung in der Risikoverteilung.
const LAYERS = [3, 5, 7, 7, 5, 1]
const node = (l: number, i: number) => [36 + l * 105, 146 + (i - (LAYERS[l] - 1) / 2) * 38 + (rand(l * 9 + i) - .5) * 14]
const ROUTE = [1, 3, 2, 5, 1, 0].map((i, l) => node(l, i))
const risk = (u: number) => 88 * Math.exp(-((Math.log(u * 6 + .25) - .35) ** 2) / .5)
function Verify() {
  const curve = seq(81).map(i => [36 + i * 6.6, 410 - risk(i / 80)])
  return <Svg>
    {LAYERS.slice(0, 5).map((n, l) => <K key={l} a={l * .06} b={.18 + l * .06} kind="draw">{seq(n).flatMap(i => seq(3).map(j => {
      const to = Math.floor(rand(l * 50 + i * 7 + j) * LAYERS[l + 1]); return <Draw key={`${i}-${j}`} d={flow(...(node(l, i) as [number, number]), ...(node(l + 1, to) as [number, number]))} cls="s-faint" /> }))}</K>)}
    {LAYERS.map((n, l) => <K key={l} a={l * .06} b={.1 + l * .06}>{seq(n).map(i => { const [x, y] = node(l, i); return <g key={i}><circle cx={f1(x)} cy={f1(y)} r="5" className="s-text f-ground" /><circle cx={f1(x)} cy={f1(y)} r="1.4" className="f-text" /></g> })}</K>)}
    {ROUTE.slice(1).map((q, i) => <K key={i} a={.3 + i * .07} b={.37 + i * .07} kind="draw"><Draw d={flow(...(ROUTE[i] as [number, number]), ...(q as [number, number]))} cls="s-bad" /></K>)}
    {ROUTE.map(([x, y], i) => <K key={i} a={.28 + i * .07} b={.32 + i * .07}>{i === 5 ? <Target x={x} y={y} /> : <><circle cx={f1(x)} cy={f1(y)} r="8.5" className="s-bad" /><circle cx={f1(x)} cy={f1(y)} r="2.6" className="f-bad" /></>}</K>)}
    <K a={.7} b={.75}>{ROUTE.slice(1).map((q, i) => <Packet key={i} bad d={flow(...(ROUTE[i] as [number, number]), ...(q as [number, number]))} delay={-i * .68} />)}</K>
    <path d={`M36 410H564${seq(21).map(i => `M${36 + i * 26.4} 410v${i % 5 ? 4 : 9}`).join('')}`} className="s-dim" />
    <K a={.3} b={.62} kind="draw"><Draw d={line(curve)} cls="s-text" /></K>
    <K a={.62} b={.76}><path d={`${line(curve.slice(52))}V410H${f1(curve[52][0])}Z`} className="f-badsoft" /><path d={`M${f1(curve[52][0])} 410V322`} className="s-bad dashed" /></K>
    <K a={.44} b={.5}><K a={.5} b={.86} kind="move" dx={330}><path d="M120 330V410M115 330h10" className="s-bad" /><circle cx="120" cy="410" r="3.4" className="f-bad" /></K></K>
  </Svg>
}

// Änderung im Code, darunter der Verlauf offener Funde.
const SRC = [[0, 60, 34], [1, 90, 40, 26], [1, 48, 110], [2, 70, 30, 88], [2, 120, 52], [2, 84, 66, 40], [2, 52, 96, 60], [1, 40], [1, 104, 38], [0, 28]]
const STEPS = [9, 9, 8, 8, 6, 5, 5, 3, 2, 2, 1, 0, 0]
function Fix() {
  const row = (i: number) => { const [ind, ...w] = SRC[i]; let x = 74 + ind * 22; return w.map(n => { const d = `M${x} ${48 + i * 21}h${n}`; x += n + 10; return d }).join('') }
  const steps = STEPS.map((v, i) => `${i ? 'H' : 'M'}${40 + i * 42}${i ? 'V' : ' '}${398 - v * 10}`).join('')
  return <Svg>
    <rect x="20" y="24" width="560" height="236" rx="6" className="sf" /><path d="M54 24V260" className="ln" />
    <path d={SRC.map((_, i) => `M34 ${48 + i * 21}h${i > 8 ? 10 : 6}`).join('')} className="s-dim" />
    {SRC.map((_, i) => i > 2 && i < 7 ? null : <path key={i} d={row(i)} className="bar" />)}
    <K a={.05} b={.16}><rect x="54" y="100" width="526" height="42" className="f-badsoft" /><path d={row(3) + row(4)} className="bar bad" /><path d="M60 111h7M60 132h7" className="s-bad" /></K>
    <K a={.2} b={.36} kind="draw"><Draw d="M112 111H336" cls="s-bad" /><Draw d="M112 132H300" cls="s-bad" /></K>
    <K a={.34} b={.5} kind="grow"><rect x="54" y="142" width="526" height="42" className="f-soft" /></K>
    <K a={.42} b={.6} kind="grow"><path d={row(5) + row(6)} className="bar tone" /></K><K a={.4} b={.46}><path d="M60 153h7M63.500 149.500v7M60 174h7M63.500 170.500v7" className="s-tone" /></K>
    <path d={seq(4).map(i => `M40 ${308 + i * 30}H560`).join('')} className="ln dashed" /><path d={`M40 300V398H560${seq(13).map(i => `M${40 + i * 42} 398v6`).join('')}`} className="s-dim" />
    <K a={.45} b={.92} kind="draw"><Draw d={`${steps}H560`} cls="s-tone" /></K>
    {STEPS.map((v, i) => i && v < STEPS[i - 1] ? <K key={i} a={.45 + i * .036} b={.49 + i * .036}><circle cx={40 + i * 42} cy={398 - v * 10} r="3" className="s-tone f-ground" /></K> : null)}
    <K a={.92} b={1} kind="pop"><Check x={560} y={398} r={11} /></K>
  </Svg>
}
export const STEP_SCENES: ReactNode[] = [<Access key="a" />, <Examine key="b" />, <Verify key="c" />, <Fix key="d" />]

/* ---------- Prüfumfang ---------- */
// Abhängigkeiten als radialer Baum, eine schlechte Bibliothek wirkt bis in den Kern.
const spoke = (n: number, r: number) => (i: number) => polar(300, 180, r, (i + .5) / n * Math.PI * 2, 1.62)
const D1 = spoke(7, 52), D2 = spoke(21, 106), D3 = spoke(63, 160)
const bend = (a: number[], b: number[]) => `M${a.map(f1).join(' ')}Q${f1((a[0] * 1.5 + b[0] * .5 - 300) * .5 + 150 + (a[0] - 300) * .1)} ${f1((a[1] * 1.5 + b[1] * .5 - 180) * .5 + 90)} ${b.map(f1).join(' ')}`
function Deps() {
  return <Svg box="0 0 600 360">
    {[52, 106, 160].map(r => <ellipse key={r} cx="300" cy="180" rx={r * 1.62} ry={r} className="ln dashed" />)}
    <K a={0} b={.2} kind="draw">{seq(7).map(i => <Draw key={i} d={line([[300, 180], D1(i)])} cls="s-text" />)}</K>
    <K a={.14} b={.36} kind="draw">{seq(21).map(i => <Draw key={i} d={line([D1(Math.floor(i / 3)), D2(i)])} cls="s-dim" />)}</K>
    <K a={.3} b={.55} kind="draw">{seq(63).map(i => <Draw key={i} d={line([D2(Math.floor(i / 3)), D3(i)])} cls="s-faint" />)}</K>
    <K a={.4} b={.58} kind="draw">{[[3, 11], [17, 24], [30, 44], [50, 57], [8, 20], [36, 47]].map(([a, b]) => <Draw key={a} d={bend(D3(a), D3(b))} cls="s-faint" />)}</K>
    <K a={.14} b={.24}><Dots p={seq(7).map(D1)} r={4} /></K><K a={.3} b={.4}><Dots p={seq(21).map(D2)} r={2.6} /></K><K a={.46} b={.6}><Dots p={seq(63).map(D3)} r={1.7} /></K>
    <circle cx="300" cy="180" r="11" className="s-tone f-ground" /><circle cx="300" cy="180" r="4" className="f-tone" />
    <K a={.62} b={.86} kind="draw"><Draw d={line([D3(40), D2(13), D1(4), [300, 180]])} cls="s-bad" /></K>
    <K a={.56} b={.66}><Target x={D3(40)[0]} y={D3(40)[1]} r={9} /></K><K a={.8} b={.9}><Dots p={[D2(13), D1(4)]} r={4} cls="f-bad" /></K>
  </Svg>
}
// Zugriffsmatrix: Rollen gegen Aktionen, geordnet nach Ähnlichkeit.
function Roles() {
  const X = (c: number) => 136 + c * 32, Y = (r: number) => 46 + r * 34, may = (r: number) => 13 - r * 1.45
  return <Svg box="0 0 600 360">
    <K a={0} b={.3} kind="draw">{['M112 46H90V80H112', 'M112 114H96V148H112', 'M112 182H92V216H112', 'M112 250H98V284H112', 'M90 63H60V131H96', 'M92 199H66V267H98', 'M60 97H32V233H66', 'M112 318H20V165H32'].map(d => <Draw key={d} d={d} cls="s-dim" />)}</K>
    <path d={seq(14).map(c => `M${X(c)} 30V334`).join('') + seq(9).map(r => `M122 ${Y(r)}H566`).join('')} className="ln" />
    {seq(9).map(r => <K key={r} a={.1 + r * .05} b={.24 + r * .05}>{seq(14).map(c => c < may(r)
      ? <circle key={c} cx={X(c)} cy={Y(r)} r={c < may(r) - 4 ? 7 : 4.4} className={c < may(r) - 4 ? 'f-text' : 's-text f-ground'} opacity={c < may(r) - 4 ? .35 + rand(r * 14 + c) * .6 : 1} />
      : <circle key={c} cx={X(c)} cy={Y(r)} r="1.8" className="f-dim" />)}</K>)}
    <K a={.5} b={.72} kind="draw"><Draw d={'M152 334' + seq(9).map(k => 8 - k).map(r => `H${f1(X(Math.ceil(may(r))) - 16)}V${Y(r) - 17}`).join('')} cls="s-tone" /></K>
    <K a={.74} b={.88}><path d={`M122 ${Y(6)}H${X(11) - 12}M${X(11)} 30V${Y(6) - 12}`} className="s-bad dashed" /><circle cx={X(11)} cy={Y(6)} r="14" className="f-ground" /><Target x={X(11)} y={Y(6)} r={10} /></K>
  </Svg>
}
// Anfragen als Parallelkoordinaten: an der dritten Achse endet, was nicht berechtigt ist.
const AX = [50, 200, 350, 550]
const REQ = seq(30).map(i => ({ y: [30 + i * 10.3, 40 + rand(i + 1) * 280, 40 + rand(i + 40) * 280, 40 + rand(i + 80) * 280], ok: rand(i + 40) < .58 }))
function Gates() {
  const path = (y: number[], n: number) => 'M' + seq(n).map(k => k ? `C${(AX[k - 1] + AX[k]) / 2} ${f1(y[k - 1])} ${(AX[k - 1] + AX[k]) / 2} ${f1(y[k])} ${AX[k]} ${f1(y[k])}` : `${AX[0]} ${f1(y[0])}`).join('')
  const hole = [190, 268, 262, 120]
  return <Svg box="0 0 600 360">
    <rect x="344" y="202" width="12" height="124" className="f-badsoft" />
    <K a={.08} b={.66} kind="draw">{REQ.filter(q => !q.ok).map((q, i) => <Draw key={i} d={path(q.y, 3)} cls="s-faint" />)}</K>
    <K a={.05} b={.7} kind="draw">{REQ.filter(q => q.ok).map((q, i) => <Draw key={i} d={path(q.y, 4)} cls={i % 5 === 2 ? 's-tone' : 's-dim'} />)}</K>
    {AX.map(x => <path key={x} d={`M${x} 22V338${seq(17).map(i => `M${x - (i % 4 ? 3 : 6)} ${24 + i * 19.500}h${i % 4 ? 6 : 12}`).join('')}`} className="s-text" />)}
    <K a={.45} b={.55}><path d={REQ.filter(q => !q.ok).map(q => `M356 ${f1(q.y[2] - 3.500)}v7`).join('')} className="s-text" /></K>
    <K a={.4} b={.84} kind="draw"><Draw d={path(hole, 4)} cls="s-bad" /></K><K a={.84} b={.92}><Packet d={path(hole, 4)} bad /><Packet d={path(REQ.find(q => q.ok)!.y, 4)} delay={1.4} /></K>
    <K a={.66} b={.78}><Target x={350} y={262} r={9} /></K>
  </Svg>
}
// Datenflüsse als Strangdiagramm: ein dünner Strang geht an ein fremdes Ziel.
function Leak() {
  const src = [[24, 96], [116, 172], [192, 268], [288, 336]], dst = [[24, 120], [140, 214], [234, 296], [322, 340]]
  const strands = seq(52).map(i => { const s = i % 4, bad = i % 13 === 6, d = bad ? 3 : Math.floor(rand(i + 5) * 3), at = (b: number[], u: number) => b[0] + 3 + u * (b[1] - b[0] - 6); return { bad, d: flow(68, at(src[s], rand(i + 20)), 532, at(dst[d], rand(i + 60))) } })
  return <Svg box="0 0 600 360">
    <K a={.08} b={.62} kind="draw">{strands.filter(s => !s.bad).map((s, i) => <Draw key={i} d={s.d} cls={i % 9 === 4 ? 's-tone' : 's-faint'} />)}</K>
    <K a={.4} b={.84} kind="draw">{strands.filter(s => s.bad).map((s, i) => <Draw key={i} d={s.d} cls="s-bad" />)}</K>
    {src.map(([a, b]) => <rect key={a} x="58" y={a} width="8" height={b - a} className="f-text" />)}{dst.map(([a, b], i) => <rect key={a} x="534" y={a} width="8" height={b - a} className={i === 3 ? 'f-bad' : 'f-text'} />)}
    <path d={src.flatMap(([a, b]) => seq(4).map(i => `M30 ${f1(a + 6 + i * (b - a - 12) / 3)}h${f1(8 + rand(a + i) * 12)}`)).join('') + dst.slice(0, 3).flatMap(([a, b]) => seq(4).map(i => `M552 ${f1(a + 6 + i * (b - a - 12) / 3)}h${f1(8 + rand(a + i) * 18)}`)).join('')} className="s-dim" />
    <path d="M300 12V348" className="ln dashed" />
    <K a={.8} b={.92}><Target x={566} y={331} r={8} />{strands.filter(s => s.bad).slice(0, 2).map((s, i) => <Packet key={i} d={s.d} bad delay={i * 1.6} />)}<Packet d={strands[4].d} delay={.8} /></K>
  </Svg>
}
// Soll und Ist je Einstellung: Ausreißer wandern zurück in den zulässigen Bereich.
function Switches() {
  const rows = seq(10).map(i => ({ y: 34 + i * 30, lo: 150 + rand(i + 3) * 150, w: 70 + rand(i + 13) * 80 })), off: Record<number, number> = { 2: 505, 5: 96, 8: 470 }
  return <Svg box="0 0 600 360">
    <path d={seq(6).map(i => `M${50 + i * 100} 18V326`).join('')} className="ln dashed" /><path d={`M50 330H550${seq(26).map(i => `M${50 + i * 20} 330v${i % 5 ? 4 : 9}`).join('')}`} className="s-dim" />
    {rows.map(({ y, lo, w }, i) => { const mid = lo + w * (.3 + rand(i + 23) * .4), a = .4 + i * .045
      return <g key={i}><path d={`M50 ${y}H550`} className="ln" />
        <K a={i * .025} b={.16 + i * .025} kind="grow"><rect x={f1(lo)} y={y - 6} width={f1(w)} height="12" className="s-dim f-faint" /></K>
        {off[i] ? <><K a={.14} b={.24}><path d={`M${off[i]} ${y}H${f1(mid)}`} className="s-bad dashed" /><circle cx={off[i]} cy={y} r="5" className="s-bad" /></K>
          <K a={a} b={a + .2} kind="move" dx={mid - off[i]}><K a={.14} b={.24}><circle cx={off[i]} cy={y} r="4" className="f-bad" /></K><K a={a + .14} b={a + .2}><circle cx={off[i]} cy={y} r="4.6" className="f-tone" /></K></K></>
          : <K a={.1 + i * .025} b={.2 + i * .025}><path d={`M${f1(mid - 12)} ${y}h24`} className="s-text" /><circle cx={f1(mid)} cy={y} r="3.6" className="f-text" /></K>}</g> })}
  </Svg>
}
export const SCOPE_SCENES: ReactNode[] = [<Deps key="a" />, <Roles key="b" />, <Gates key="c" />, <Leak key="d" />, <Switches key="e" />]

/* ---------- Sicherheitsfreigabe: der Agent bekommt seinen Ausweis ---------- */
// Agent als Rechenkern: segmentierter Orbit, Knotengeflecht, aktiver Kern. v gibt jedem Agenten eine eigene Struktur.
const Agent = ({ x, y, k = 1, v = 3 }: { x: number; y: number; k?: number; v?: number }) => {
  const n = 5 + (v % 4), w = 1.3 / k, p = seq(n).map(i => polar(0, 0, 30, i / n * Math.PI * 2 - Math.PI / 2))
  return <g transform={`translate(${x} ${y}) scale(${k})`}>
    <circle r="50" className="s-tone spin" pathLength={100} style={{ strokeWidth: w, strokeDasharray: '30 6 4 6 22 6 20 6', animationDuration: '40s' }} />
    <circle r="42" className="s-dim" pathLength={120} style={{ strokeWidth: 5, strokeDasharray: '.3 1.7' }} />
    <path d={seq(n).flatMap(i => seq(i).map(j => line([p[i], p[j]]))).join('')} className="s-dim" style={{ strokeWidth: w * .8 }} />
    <Dots p={p} r={2.6 / Math.sqrt(k)} /><circle r={4.5 / Math.sqrt(k)} className="f-tone" />
  </g>
}
// Guilloche wie auf Ausweisen und Banknoten.
const guilloche = (cx: number, cy: number, r: number, amp: number, n: number, ph: number) => line(seq(361).map(i => { const w = i / 180 * Math.PI; return polar(cx, cy, r + amp * Math.sin(n * w + ph), w) }))
const AGENTS = [[52, 84], [30, 220], [52, 356], [548, 84], [570, 220], [548, 356]]
export const ClearanceScene = () => <Svg>
  {AGENTS.map(([x, y], i) => { const l = x < 300, ds = seq(5).map(j => flow(l ? x + 24 : x - 24, y + (j - 2) * 2.4, l ? 190 : 410, 220 + (Math.floor(y / 140) - 1) * 34 + (j - 2) * 5)); return <g key={i}>
    <K a={.6 + i * .03} b={.8 + i * .03} kind="draw">{ds.map((d, j) => <Draw key={j} d={d} cls={j === 2 ? 's-tone' : 's-faint'} />)}</K>
    <K a={.88} b={.95}><Packet d={ds[2]} delay={i * .6} /></K><K a={.05 + i * .04} b={.2 + i * .04}><Agent x={x} y={y} k={.44} v={i} /></K></g> })}
  <K a={0} b={.22} dy={-90}>
    <path d="M284 -60L298 62M316 -60L302 62" className="s-dim" /><rect x="190" y="62" width="220" height="316" rx="10" className="sf solid" /><rect x="198" y="70" width="204" height="300" rx="5" className="ln" /><rect x="282" y="78" width="36" height="6" rx="3" className="s-dim" />
    {seq(6).map(i => <path key={i} d={guilloche(300, 184, 76, 11, 14, i * Math.PI / 3)} className="s-faint" />)}
    <Agent x={300} y={184} k={1.1} />
    <path d="M216 296h92M216 310h64M216 324h78" className="bar" /><path d={seq(34).map(i => `M${216 + i * 5} 342v18`).filter((_, i) => rand(i + 4) > .34).join('')} className="s-text" />
  </K>
  <K a={.58} b={.64} kind="out"><K a={.2} b={.26}><K a={.24} b={.56} kind="move" dy={296}><path d="M182 72H418M182 68v8M418 68v8" className="s-tone" /></K></K></K>
  <K a={.56} b={.7}><rect x="190" y="62" width="220" height="316" rx="10" className="s-tone" /></K><K a={.6} b={.72} kind="pop"><Check x={376} y={308} r={15} /></K>
</Svg>

/* ---------- Das bekommen Sie: ein Bericht füllt sich ---------- */
const Ink = ({ x, y, w }: { x: number; y: number; w: number }) => <path d={`M${x} ${y}h${w}`} className="p-text" />
const HIST = seq(36).map(i => Math.max(3, 70 * Math.exp(-((i - 12) ** 2) / 70) + 30 * Math.exp(-((i - 26) ** 2) / 14) + rand(i) * 9))
export const ReportScene = () => <Svg box="0 0 560 660">
  <rect x="70" y="28" width="430" height="606" rx="5" className="p-back" transform="rotate(3 280 330)" /><rect x="66" y="26" width="430" height="606" rx="5" className="p-back" transform="rotate(-2 280 330)" /><rect x="62" y="22" width="436" height="614" rx="5" className="p-paper" />
  <g transform="translate(106 64)">{seq(8).map(r => <path key={r} d="M0 -13V13" className="p-green" transform={`rotate(${r * 22.5})`} />)}</g>
  <Ink x={134} y={58} w={150} /><Ink x={134} y={70} w={92} /><Ink x={404} y={58} w={64} /><Ink x={428} y={70} w={40} /><path d="M92 92H468" className="p-line" />
  <path d={seq(4).map(i => `M92 ${118 + i * 28}H468`).join('')} className="p-line" /><path d={`M92 202H468${seq(19).map(i => `M${92 + i * 20.89} 202v5`).join('')}`} className="p-ax" />
  {seq(6).map(q => <K key={q} a={.02 + q * .02} b={.09 + q * .02} kind="rise"><path d={HIST.slice(q * 6, q * 6 + 6).map((h, i) => `M${f1(94 + (q * 6 + i) * 10.4)} 202v${f1(-h)}h7V202z`).join('')} className={q === 4 ? 'p-fill' : 'p-grey'} /></K>)}
  <path d={seq(5).map(i => `M92 ${236 + i * 18}H468`).join('') + seq(9).map(i => `M${92 + i * 47} 236V308`).join('')} className="p-line" />
  <K a={.18} b={.28} kind="draw">{seq(4).map(i => <Draw key={i} d={line(seq(9).map(j => [92 + j * 47, 298 - j * (2 + i * 1.4) - rand(i * 9 + j) * 20]))} cls="p-ax" />)}</K>
  <K a={.21} b={.34} kind="draw"><Draw d="M92 300L139 292L186 294L233 276L280 280L327 262L374 266L421 244L468 240" cls="p-red" /></K>
  <K a={.32} b={.38}><circle cx="421" cy="244" r="9" className="p-red" /><circle cx="421" cy="244" r="2.6" className="p-redfill" /><path d="M421 253V308" className="p-red dashed" /></K>
  <path d="M112 334V420" className="p-line" /><Ink x={124} y={342} w={140} /><Ink x={124} y={412} w={96} />
  <K a={.4} b={.46}><rect x="92" y="350" width="376" height="26" className="p-redsoft" /><path d="M124 359h88M220 359h52M124 369h120M98 359h7M98 369h7" className="p-text red" /></K><K a={.45} b={.52} kind="draw"><Draw d="M120 364H290" cls="p-red" /></K>
  <K a={.5} b={.58} kind="grow"><rect x="92" y="378" width="376" height="26" className="p-soft" /><path d="M124 387h70M202 387h110M124 397h154M98 387h7M98 397h7" className="p-text green" /></K>
  {seq(4).map(i => { const y = 442 + i * 19; return <g key={i}><Ink x={92} y={y} w={50 + rand(i) * 30} /><path d={`M190 ${y}H430`} className="p-line" />
    <K a={.6 + i * .035} b={.68 + i * .035} kind="grow"><path d={`M${220 + i * 14} ${y}h${120 - i * 9}M${220 + i * 14} ${y - 4}v8M${340 + i * 5} ${y - 4}v8`} className="p-ax" /></K><K a={.64 + i * .035} b={.7 + i * .035} kind="pop"><circle cx={276 + i * 11} cy={y} r="3.6" className="p-fill" /><path d={`M446 ${y}l5 5l10 -11`} className="p-green" /></K></g> })}
  <path d="M92 520H468" className="p-line" /><Ink x={92} y={546} w={170} /><Ink x={92} y={558} w={190} /><Ink x={92} y={570} w={150} /><Ink x={92} y={582} w={176} /><Ink x={92} y={594} w={84} />
  {/* Stempel: Standort Graz */}
  <K a={.82} b={.93} kind="stamp"><g transform="rotate(-8 402 566)"><circle cx="402" cy="566" r="46" className="p-green" /><path d={radial(402, 566, 72, 39, i => i % 6 ? 42 : 45)} className="p-green" />{seq(4).map(i => <path key={i} d={guilloche(402, 566, 31, 4, 12, i * Math.PI / 2)} className="p-green thin" />)}<path d="M402 584c-9 -11 -13 -17 -13 -23a13 13 0 0 1 26 0c0 6 -4 12 -13 23z" className="p-fill" /><circle cx="402" cy="561" r="4.500" className="p-paper" /></g></K>
</Svg>

/* ---------- Breite Szenen über Domain-Test, Lab und Kontakt ---------- */
const W = '0 0 900 230'
const Glyph = ({ i }: { i: number }) => [
  <path key="0" d="M-18 -12h36v24h-36zM-18 -12l18 14l18 -14" className="s-text" />,
  <path key="1" d="M-13 -2h26v18h-26zM-8 -2v-7a8 8 0 0 1 16 0v7" className="s-text" />,
  <g key="2"><rect x="-17" y="-15" width="34" height="13" rx="4" className="s-text" /><rect x="-17" y="4" width="34" height="13" rx="4" className="s-text" /></g>,
  <path key="3" d="M-8 -12l-12 12l12 12M8 -12l12 12l-12 12" className="s-text" />,
][i]
// Prüfpunkt als Messinstrument: Skalenring, Zeigerbogen, Symbol.
const Gauge = ({ x, y, i, a }: { x: number; y: number; i: number; a: number }) => { const bad = i === 2, v = [.92, .86, .34, .78][i]
  return <><K a={a} b={a + .12}><circle cx={x} cy={y} r="38" className="ln f-ground" /><path d={radial(x, y, 60, 32, n => n % 5 ? 35 : 38)} className="s-dim" /><g transform={`translate(${x} ${y}) scale(.72)`}><Glyph i={i} /></g></K>
    <K a={a + .1} b={a + .3} kind="draw"><path d={line(seq(41).map(n => polar(x, y, 43, -Math.PI / 2 + n / 40 * v * Math.PI * 2)))} pathLength={1} className={bad ? 's-bad' : 's-tone'} /></K>
    <K a={a + .28} b={a + .36} kind="pop">{bad ? <Cross x={x + 31} y={y - 31} /> : <Check x={x + 31} y={y - 31} />}</K></> }
export const ProbeScene = () => <Svg box="0 0 320 480">
  {[60, 180, 300, 420].map((y, i) => { const ds = seq(7).map(j => flow(0, 240 + (i - 1.5) * 16 + (j - 3) * 2, 210, y + (j - 3) * 6)); return <g key={y}>
    <K a={.22 + i * .08} b={.48 + i * .08} kind="draw">{ds.map((d, j) => <Draw key={j} d={d} cls={j === 3 ? (i === 2 ? 's-bad' : 's-tone') : 's-faint'} />)}</K>
    <Packet d={ds[3]} bad={i === 2} delay={i * .7} /><Gauge x={258} y={y} i={i} a={.38 + i * .08} /></g> })}
</Svg>
// Handy: die Fühler laufen vom Formular nach unten.
export const ProbeSceneDown = () => <Svg box="0 0 400 190">
  {[50, 150, 250, 350].map((x, i) => { const ds = seq(7).map(j => drop(200 + (i - 1.5) * 12 + (j - 3) * 1.6, 0, x + (j - 3) * 5, 92)); return <g key={x}>
    <K a={.08 + i * .08} b={.34 + i * .08} kind="draw">{ds.map((d, j) => <Draw key={j} d={d} cls={j === 3 ? (i === 2 ? 's-bad' : 's-tone') : 's-faint'} />)}</K>
    <Packet d={ds[3]} bad={i === 2} delay={i * .7} /><Gauge x={x} y={140} i={i} a={.24 + i * .08} /></g> })}
</Svg>
// Forschung (gewachsene Struktur) und Systeme (geordnetes Gitter), dazwischen laufende Rückkopplung.
const LabScene = () => { const up = (j: number) => `M${308 + j} ${92 - j * 3}C400 ${40 - j * 6} 500 ${40 - j * 6} ${592 - j} ${92 - j * 3}`, dn = (j: number) => `M${592 - j} ${138 + j * 3}C500 ${190 + j * 6} 400 ${190 + j * 6} ${308 + j} ${138 + j * 3}`
  const grid = seq(169).map(i => [(i % 13 - 6) * 14, (Math.floor(i / 13) - 6) * 14]).filter(([x, y]) => x * x + y * y < 82 * 82)
  return <Svg box={W}>
    <K a={.3} b={.7} kind="draw">{seq(7).map(j => <Draw key={j} d={up(j)} cls={j === 3 ? 's-tone' : 's-faint'} />)}</K><K a={.4} b={.8} kind="draw">{seq(7).map(j => <Draw key={j} d={dn(j)} cls={j === 3 ? 's-tone' : 's-faint'} />)}</K>
    <Packet d={up(3)} /><Packet d={up(3)} delay={1.7} /><Packet d={dn(3)} delay={.8} /><Packet d={dn(3)} delay={2.5} />
    <K a={0} b={.35} dx={-70}><circle cx="205" cy="115" r="98" className="ln" /><path d={radial(205, 115, 90, 98, i => i % 5 ? 101 : 106)} className="s-dim" /><Dots p={sunflower(205, 115, 190, 6.3)} r={1.5} /><Dots p={sunflower(205, 115, 190, 6.3).filter((_, i) => i % 13 === 5)} r={2.8} cls="f-tone" /></K>
    <K a={0} b={.35} dx={70}><circle cx="695" cy="115" r="98" className="ln" /><path d={radial(695, 115, 90, 98, i => i % 5 ? 101 : 106)} className="s-dim" /><g transform="translate(695 115)"><path d={seq(11).map(i => { const c = (i - 5) * 14, h = Math.floor(Math.sqrt(82 * 82 - c * c) / 14) * 14; return `M${c} ${-h}V${h}M${-h} ${c}H${h}` }).join('')} className="ln" /><Dots p={grid} r={1.5} /><path d="M-56 42H-14V0H28V-42H56" className="s-tone" /><Dots p={[[-56, 42], [-14, 42], [-14, 0], [28, 0], [28, -42], [56, -42]]} r={2.8} cls="f-tone" /></g></K>
  </Svg> }
// Nachricht, zwölf Stunden, Mensch.
const ContactScene = () => { const go = 'M178 116H376', on = 'M524 116H716', back = 'M784 176C700 226 200 226 116 170'
  return <Svg box={W}>
    <path d={`${go}${on}`} className="ln" /><path d={seq(20).map(i => `M${184 + i * 10} 112v8M${530 + i * 9.600} 112v8`).join('')} className="ln" /><path d={back} className="ln dashed" />
    <K a={.15} b={.38} kind="draw"><Draw d={go} cls="s-tone" /></K><K a={.5} b={.68} kind="draw"><Draw d={on} cls="s-tone" /></K><K a={.7} b={.95} kind="draw"><Draw d={back} cls="s-tone" /></K>
    <Packet d={go} /><Packet d={on} delay={1.2} /><Packet d={back} dur={5} />
    <K a={0} b={.2}><rect x="60" y="78" width="112" height="76" rx="4" className="sf solid" /><path d="M60 82L116 122L172 82M60 150L98 112M172 150L134 112" className="s-text" /></K>
    <circle cx="450" cy="116" r="70" className="ln" /><path d={radial(450, 116, 60, 70, i => i % 5 ? 65 : 58)} className="s-dim" /><K a={.3} b={.66} kind="draw"><path d={line(seq(73).map(n => polar(450, 116, 76, -Math.PI / 2 + n / 72 * Math.PI * 2)))} pathLength={1} className="s-tone" /></K>
    <path d="M450 116V70M450 116L482 134" className="s-text" /><circle cx="450" cy="116" r="3.500" className="f-tone" />
    <K a={.1} b={.3}><circle cx="784" cy="116" r="60" className="ln f-ground" /><path d={radial(784, 116, 72, 60, i => i % 6 ? 63 : 67)} className="s-dim" /><circle cx="784" cy="98" r="17" className="s-text" /><path d="M752 148c0 -36 64 -36 64 0" className="s-text" /></K>
    <K a={.9} b={1} kind="pop"><Check x={172} y={78} r={13} /></K>
  </Svg> }
export const STRIPS = { lab: <LabScene />, contact: <ContactScene /> }

/* ---------- Lab: ein Bild je Absatz ---------- */
// Aus einem Kern wächst Schale um Schale ein Gefüge: jeder Punkt verbindet sich mit seinen nächsten Nachbarn.
const CLOUD = sunflower(300, 220, 210, 13.6).map(([x, y], i) => [x + (rand(i) - .5) * 9, y + (rand(i + 300) - .5) * 9])
const LINKS = CLOUD.flatMap((p, i) => CLOUD.map((q, j) => ({ i, j, l: Math.hypot(p[0] - q[0], p[1] - q[1]) })).filter(e => e.j < i).sort((a, b) => a.l - b.l).slice(0, 3))
const Emergence = () => <Svg>
  {seq(7).map(s => { const lo = s * 30, hi = lo + 30, a = .04 + s * .11; return <g key={s}>
    <K a={a} b={a + .16}><path d={LINKS.filter(e => e.i >= lo && e.i < hi).map(e => line([CLOUD[e.i], CLOUD[e.j]])).join('')} className={s < 2 ? 's-text' : 's-dim'} /></K>
    <K a={a} b={a + .1}><Dots p={CLOUD.slice(lo, hi)} r={3.4 - s * .28} cls={s === 0 ? 'f-tone' : 'f-text'} /></K></g> })}
  <K a={.72} b={.96} kind="draw">{[[0, 199], [0, 176], [0, 204]].map(([, to]) => { const p = [CLOUD[to]]; let i = to; while (i > 6) { const e = LINKS.filter(x => x.i === i).sort((a, b) => a.j - b.j)[0]; i = e.j; p.push(CLOUD[i]) } return <Draw key={to} d={line(p)} cls="s-tone" /> })}</K>
  {[70, 132, 198].map(r => <circle key={r} cx="300" cy="220" r={r} className="ln dashed" />)}
</Svg>

// Mensch und KI: zwei Scharen von Verläufen, die über die Jahre in ein gemeinsames Muster finden.
const wave = (s: number, j: number) => line(seq(91).map(i => { const u = i / 90; return [60 + i * 5.5, 176 + s * 96 * (1 - u) ** 1.7 + Math.sin(u * 27 + (s > 0 ? 2.4 : 0) * (1 - u)) * (14 + 26 * u) + (j - 5) * (7.500 - 6 * u) + Math.sin(u * 60 + j * 2) * 5 * (1 - u)] }))
const Patterns = () => <Svg>
  <path d={seq(5).map(i => `M60 ${56 + i * 60}H555`).join('')} className="ln dashed" /><path d={`M60 40V310H555${seq(37).map(i => `M${60 + i * 13.75} 310v${i % 12 ? 4 : 10}`).join('')}`} className="s-dim" />
  {[-1, 1].map(s => <K key={s} a={.06} b={.86} kind="draw">{seq(11).map(j => <Draw key={j} d={wave(s, j)} cls={j === 5 ? (s < 0 ? 's-text' : 's-tone') : 's-faint'} />)}</K>)}
  {seq(10).map(q => <K key={q} a={.1 + q * .075} b={.18 + q * .075} kind="rise"><path d={seq(6).map(i => { const n = q * 6 + i, u = n / 59, h = 6 + 52 * u ** 1.5 + rand(n) * 14 * (1 - u * .6); return `M${f1(60 + n * 8.3)} 408v${f1(-h)}h5V408z` }).join('')} className={q > 7 ? 'f-tone' : 'f-dim'} /></K>)}
  <path d="M60 408H555" className="s-dim" />
</Svg>

// Vier Systeme als Schichten, Agenten docken an.
const Stack = () => <Svg>
  {['KERNEL', 'ERIS', 'SELFGRAPH', "Laura's Agents"].map((name, i) => { const y = 350 - i * 74, at = (u: number, v: number) => [220 + (u - v) * 160, y - 62 + (u + v) * 62], pts = seq(81).map(n => at((n % 9 + .5) / 9, (Math.floor(n / 9) + .5) / 9)); return <K key={name} a={.04 + i * .15} b={.22 + i * .15} dy={-90}>
    <path d={`M60 ${y}V${y + 9}L220 ${y + 71}L380 ${y + 9}V${y}`} className="sf solid" /><path d={`M220 ${y - 62}L380 ${y}L220 ${y + 62}L60 ${y}Z`} className={i === 3 ? 's-tone f-ground' : 'sf solid'} />
    <path d={seq(8).map(n => line([at((n + 1) / 9, 0), at((n + 1) / 9, 1)]) + line([at(0, (n + 1) / 9), at(1, (n + 1) / 9)])).join('')} className="ln" />
    <Dots p={pts.filter((_, n) => rand(n + i * 90) > .62)} r={1.7} /><Dots p={pts.filter((_, n) => rand(n + i * 90) > .93)} r={3} cls="f-tone" />
    <path d={`M386 ${y + 4}H426M426 ${y - 2}v12`} className="s-dim" /><text x="438" y={y + 10} className="f-text" style={{ fontSize: 18, fontWeight: 600 }}>{name}</text></K> })}
  {[[70, 34], [220, 22], [370, 34]].map(([x, y], i) => <g key={x}><K a={.7 + i * .06} b={.84 + i * .06} kind="draw">{seq(5).map(j => <Draw key={j} d={drop(x + (j - 2) * 3, y + 24, 220 + (i - 1) * 60 + (j - 2) * 9, 128)} cls={j === 2 ? 's-tone' : 's-faint'} />)}</K><Packet d={drop(x, y + 24, 220 + (i - 1) * 60, 128)} delay={i * .9} /><K a={.64 + i * .06} b={.76 + i * .06}><Agent x={x} y={y} k={.42} v={i} /></K></g>)}
</Svg>
export const LAB_SCENES: ReactNode[] = [<LabScene key="0" />, <Emergence key="1" />, <Patterns key="2" />, <Stack key="3" />]
