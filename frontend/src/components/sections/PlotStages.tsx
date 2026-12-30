// Bewegte Abschnitte der Unterseiten: Ablauf als Strang, Kartenfahrt, Bereichskarten, 24-Stunden-Uhr.
// Die Texte sind normales HTML und stehen immer vollständig im Dokument, die Bilder zeichnet lib/flow/plots.
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { useScrub, useSwipe } from '../../hooks/useScrub'
import { clamp, drawClock, drawPlot, type PlotName } from '../../lib/flow/plots'
import { makeRiver, type River } from '../../lib/flow/river'
import { useMobile } from './shared'
import './ScrollFx.css'
import './PlotStages.css'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Ruft frame nur auf, solange die Fläche sichtbar ist. Bei reduzierter Bewegung einmal je Größe, dann mit now = 0.
function useFrames(ref: RefObject<HTMLCanvasElement | null>, frame: (now: number, dt: number) => void) {
  const fn = useRef(frame)
  useEffect(() => { fn.current = frame })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0, last = 0
    if (still()) {
      const once = () => fn.current(0, 0), ro = new ResizeObserver(once)
      ro.observe(el); document.fonts?.ready.then(once)
      return () => ro.disconnect()
    }
    const loop = (now: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; fn.current(now, dt) }
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(loop) }, { rootMargin: '10%' })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [ref])
}
// Kleine Zeichnungen in 2D: pen() leert die Fläche und wird nur geholt, wenn wirklich neu gezeichnet wird.
type Paint = (now: number, dt: number, pen: () => { c: CanvasRenderingContext2D; w: number; h: number } | null) => void
function penFor(el: HTMLCanvasElement | null, scale: (el: HTMLCanvasElement) => number) {
  const c = el?.getContext('2d'), w = el?.clientWidth, h = el?.clientHeight
  if (!el || !c || !w || !h) return null
  const d = scale(el), W = Math.round(w * d), H = Math.round(h * d)
  if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
  c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h)
  return { c, w, h }
}
// Die Seite steht auf zoom .9: nur mit der tatsächlichen Breite trifft jeder Bildpunkt genau einen Bildschirmpunkt.
// Auf einfachen Bildschirmen zusätzlich doppelt so fein zeichnen, damit dünne Linien sauber bleiben.
const fine = (el: HTMLCanvasElement) => { const dpr = window.devicePixelRatio || 1; return el.getBoundingClientRect().width / el.clientWidth * (dpr < 1.5 ? dpr * 2 : Math.min(dpr, 2)) }
function usePaint(ref: RefObject<HTMLCanvasElement | null>, paint: Paint, scale = fine) {
  useFrames(ref, (now, dt) => paint(now, dt, () => penFor(ref.current, scale)))
}

/* ---------- Ablauf als Strang: eine Folge von Stationen, die beim Scrollen vorbeizieht ---------- */
export type FlowStep = { text: string; icon: ReactNode }
export function FlowStage({ head, steps }: { head: ReactNode; steps: FlowStep[] }) {
  const rail = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), cur = useRef(NaN), river = useRef<River>(null)
  const tall = useMobile(900)
  useFrames(canvas, (now, dt) => {
    const r = rail.current!.getBoundingClientRect(), goal = clamp(-r.top / Math.max(1, r.height - window.innerHeight))
    cur.current = Number.isNaN(cur.current) ? goal : cur.current + (goal - cur.current) * (1 - Math.exp(-dt * 5))
    river.current ??= makeRiver(canvas.current!)
    const li = rail.current!.querySelectorAll<HTMLElement>('.plt-flow > li')
    river.current(cur.current, steps.length, now / 1000, tall).forEach((s, j) => {
      const el = li[j]
      el.style.visibility = s.k > .01 ? 'visible' : 'hidden'
      if (s.k <= .01) return
      el.style.setProperty('--x', `${s.x.toFixed(1)}px`); el.style.setProperty('--y', `${s.y.toFixed(1)}px`); el.style.setProperty('--k', s.k.toFixed(3)); el.style.setProperty('--sc', s.own)
    })
  })
  return (
    <>
      {tall && <div className="plt-flowhead">{head}</div>}
      <div ref={rail} className="irf-rail plt-rail" style={{ '--len': 1 + steps.length * .5 } as CSSProperties}>
        <div className="irf-stage plt-chains">
          {!tall && <div className="plt-flowhead">{head}</div>}
          <div className="plt-chains__area">
            <canvas ref={canvas} aria-hidden="true" />
            <ol className="plt-flow">{steps.map((s, i) => <li key={s.text}><span className="plt-node"><i aria-hidden="true">{s.icon}</i>{s.icon}<b>{i + 1}</b></span><div className="plt-step">{s.text}</div></li>)}</ol>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------- Karten fahren quer ---------- */
function DeckArt({ name }: { name: PlotName }) {
  const ref = useRef<HTMLCanvasElement>(null), was = useRef('')
  usePaint(ref, (now, _dt, pen) => {
    const d = Math.abs(parseFloat(ref.current!.closest<HTMLElement>('[data-scene]')!.style.getPropertyValue('--d') || '0'))
    const u = clamp(1.25 - d * 1.2), t = d < .5 ? now / 1000 : 0, key = d < .5 ? String(now) : `${u.toFixed(3)}|${ref.current!.clientWidth}`
    if (d > 1.6 || key === was.current) return
    was.current = key
    const p = pen()
    if (p) drawPlot(p.c, name, p.w, p.h, u, t)
  })
  return <canvas ref={ref} aria-hidden="true" />
}
export function DeckStage({ id, title, sub, cards }: { id?: string; title: string; sub: string; cards: { title: string; text: string; plot: PlotName }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'drift')
  useSwipe(ref, useMobile(900))
  return (
    <div ref={ref} id={id} className="irf-rail irf-rail--deck plt-rail" style={{ '--len': 1 + cards.length * .76 } as CSSProperties}>
      <div className="irf-stage plt-deck">
        <div className="plt-deck__head"><h2>{title}</h2><p>{sub}</p></div>
        <div className="plt-deck__cards">
          {cards.map(c => <article key={c.title} data-scene className="plt-card"><DeckArt name={c.plot} /><h3>{c.title}</h3><p>{c.text}</p></article>)}
        </div>
      </div>
    </div>
  )
}

/* ---------- Kurze Punkte ohne Kasten, mit denselben Kacheln wie am Strang ---------- */
export const Node = ({ children }: { children: ReactNode }) => <div className="plt-node plt-node--still" aria-hidden="true"><i>{children}</i>{children}</div>

/* ---------- Bereichskarten: zeichnet sich beim Hereinscrollen, danach reihum und beim Zeigen noch einmal (n = 0: nur einmal) ---------- */
const DRAW = 2.4, TURN = 3
export function TileArt({ name, i, n }: { name: PlotName; i: number; n: number }) {
  const ref = useRef<HTMLCanvasElement>(null), from = useRef(NaN), first = useRef(true)
  useEffect(() => {
    const tile = ref.current!.closest('a'), again = () => { if (performance.now() / 1000 - from.current > DRAW) from.current = performance.now() / 1000 }
    tile?.addEventListener('pointerenter', again)
    return () => tile?.removeEventListener('pointerenter', again)
  }, [])
  usePaint(ref, (now, _dt, pen) => {
    const t = now / 1000
    if (!now) { const p = pen(); if (p) drawPlot(p.c, name, p.w, p.h, 1, 0); return }
    if (Number.isNaN(from.current)) from.current = t + i * .16
    let u = (t - from.current) / DRAW
    if (u > 1) first.current = false
    if (u > 1 && t - from.current > TURN * 2 && Math.floor(t / TURN) % n === i) { from.current = t; u = 0 }
    const p = pen()
    if (p) drawPlot(p.c, name, p.w, p.h, clamp(u), t, first.current || u >= 1 ? 0 : .28)
  })
  return <canvas ref={ref} className="plt-tile" aria-hidden="true" />
}

/* ---------- Zeichnung, die beim ersten Erscheinen entsteht und sich danach nur bewegt, wenn ihre Karte vorne ist oder gezeigt wird ---------- */
// Stand der Zeichnung (u = Aufbau, t = Zeit). Karte und große Ansicht teilen ihn, damit beim Öffnen und Schließen nichts springt.
type Clock = { u: number; t: number }
const clocks = new WeakMap<Element, Clock>()
function clockOf(el: Element) {
  let clock = clocks.get(el)
  if (!clock) clocks.set(el, clock = { u: 0, t: 0 })
  return clock
}
function CardArt({ name }: { name: PlotName }) {
  const ref = useRef<HTMLCanvasElement>(null), was = useRef('')
  usePaint(ref, (now, dt, pen) => {
    const el = ref.current!, card = el.closest('article')!, clock = clockOf(el)
    if (card.hasAttribute('data-away')) return // die große Ansicht führt die Uhr
    clock.u = now ? clamp(clock.u + dt / 2) : 1
    if (now && card.matches('[data-on], :hover')) clock.t += dt
    const key = `${clock.u}|${clock.t}|${el.clientWidth}|${el.clientHeight}|${document.documentElement.dataset.theme}`
    if (key === was.current) return
    const p = pen()
    if (p) { was.current = key; drawPlot(p.c, name, p.w, p.h, clock.u, clock.t) }
  })
  return <canvas ref={ref} aria-hidden="true" />
}

/* ---------- Kartenreihe der Serviceseiten: fährt beim Scrollen von der ersten bis zur letzten Karte ---------- */
export type RowCard = { title: string; text: string; plot: PlotName; foot: ReactNode }
export function CardRow({ title, cards }: { title: string; cards: RowCard[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'drift')
  useSwipe(ref, useMobile(900))
  return (
    <div ref={ref} className="irf-rail irf-rail--deck plt-rail plt-row" style={{ '--n': cards.length, '--len': 1 + cards.length * .62 } as CSSProperties}>
      <h2 className="data-sr-only">{title}</h2>
      <div className="irf-stage">
        {cards.map((c, i) => <article key={c.title} data-scene className="plt-tap" style={{ '--i': i } as CSSProperties}><h3>{c.title}</h3><p>{c.text}</p><CardArt name={c.plot} />{c.foot}</article>)}
      </div>
    </div>
  )
}

/* ---------- Text, der Wort für Wort hell wird (Ablauf in PlotStages.css) ---------- */
export function Words({ text, from = 0 }: { text: string; from?: number }) {
  return <>{text.split(' ').map((w, i) => <span key={i} className="plt-w" style={{ '--w': from + i } as CSSProperties}>{w} </span>)}</>
}
export function ReadAlong({ title, text, children }: { title: string; text: string[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'view')
  return <div ref={ref} className="plt-read"><h2>{title}</h2><div>{text.map(p => <p key={p} data-scene style={{ '--n': p.split(' ').length } as CSSProperties}><Words text={p} /></p>)}{children}</div></div>
}

/* ---------- Pipeline: Module untereinander, das Verbindungsstück füllt sich, sobald das nächste Modul kommt ---------- */
export function PipeFlow({ steps }: { steps: { title: string; text: string; icon: ReactNode }[] }) {
  const ref = useRef<HTMLOListElement>(null)
  useScrub(ref, 'view')
  return <ol ref={ref} className="plt-pipe">{steps.map((s, i) => <li key={s.title} data-scene style={{ '--i': i } as CSSProperties}><span className="plt-node plt-node--still"><i aria-hidden="true">{s.icon}</i>{s.icon}<b>{i + 1}</b></span><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}</ol>
}

/* ---------- Vier Felder mit eigener Zeichnung, abwechselnd breit und schmal ---------- */
export function Bento({ items }: { items: { text: string; plot: PlotName }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'view')
  return <div ref={ref} className="plt-bento">{items.map(f => <article key={f.text} data-scene><p>{f.text}</p><CardArt name={f.plot} /></article>)}</div>
}

/* ---------- Zeichnung beim Eintauchen: übernimmt den Stand der Karte, ruht während des Flugs und läuft danach sanft an ---------- */
// Die Feinheit hängt hier nicht an der sichtbaren Breite: die ändert sich im Flug, und jede Änderung legte die Fläche neu an.
const steady = () => (parseFloat(getComputedStyle(document.documentElement).zoom) || 1) * Math.min(window.devicePixelRatio || 1, 2)
// Ohne Karte als Quelle (World Model) steht sie sofort fertig da.
export function DiveArt({ name, source, rest = 0 }: { name: PlotName; source?: Element; rest?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), age = useRef(0), was = useRef('')
  const paint = (pen: () => ReturnType<typeof penFor>) => {
    const el = ref.current!, clock = clockOf(source ?? el), key = `${clock.u}|${clock.t}|${el.clientWidth}|${el.clientHeight}|${document.documentElement.dataset.theme}`
    if (key === was.current) return
    const p = pen()
    if (p) { was.current = key; drawPlot(p.c, name, p.w, p.h, clock.u, clock.t) }
  }
  // Das erste Bild steht, bevor die Karte ihre Zeichnung abgibt.
  useLayoutEffect(() => { if (source) paint(() => penFor(ref.current, steady)) })
  usePaint(ref, (now, dt, pen) => {
    const clock = clockOf(source ?? ref.current!)
    age.current += dt
    if (!source || !now) clock.u = 1
    if (!now) { paint(pen); return }
    if (age.current > rest && !ref.current!.closest('[data-out]')) { clock.u = clamp(clock.u + dt / 2); clock.t += dt * clamp((age.current - rest) / .8) }
    paint(pen)
  }, source ? steady : fine)
  return <canvas ref={ref} aria-hidden="true" />
}

/* ---------- Managed SOC: Punkte haken sich ab, während die Uhr 24 Stunden läuft ---------- */
const DUE = [0, 1, 24] // Stunde, ab der ein Punkt erfüllt ist; alle weiteren gelten von Anfang an
export function SocClock({ children, points, actions }: { children: ReactNode; points: readonly string[]; actions: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), cur = useRef(0), was = useRef('')
  usePaint(ref, (now, dt, pen) => {
    const r = ref.current!.getBoundingClientRect(), vh = window.innerHeight
    const goal = now ? clamp((vh * .95 - r.top - r.height * .4) / (vh * .4)) : 1
    cur.current = now ? cur.current + clamp(goal - cur.current, -dt * .5, dt * .28) : 1
    const key = `${cur.current.toFixed(4)}|${ref.current!.clientWidth}|${document.documentElement.dataset.theme}`
    if (now && key === was.current) return
    was.current = key
    box.current!.querySelectorAll('li').forEach((li, i) => li.toggleAttribute('data-wait', cur.current * 24 < (DUE[i] ?? 0) - .001))
    const p = pen()
    if (p) drawClock(p.c, p.w, p.h, cur.current)
  })
  return (
    <div ref={box} className="plt-soc">
      <div>
        {children}
        <ul>{points.map(p => <li key={p}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" /><path pathLength={1} d="M7.4 12.4l3.1 3.1 6.2-6.6" /></svg>{p}</li>)}</ul>
        <div className="plt-soc__actions">{actions}</div>
      </div>
      <canvas ref={ref} aria-hidden="true" />
    </div>
  )
}
