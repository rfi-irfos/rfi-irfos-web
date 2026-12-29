// Handy: ein Wisch, eine Stufe (Simeon 29.12.2026). Unsichtbare Marken liegen genau dort, wo jede Szene am besten steht;
// scroll-snap-stop hält an jeder davon, egal wie schnell der Finger war. Nur auf Seiten mit Scroll-Szenen, Lesetexte scrollen frei.
import { useEffect } from 'react'
import { tailOf } from './useScrub'

const BLOCKS = 'h1, h2, h3, p, form, article, li, [data-scene], .svc-faq > *, .svc-tile'

function stations(): number[] {
  const root = document.documentElement, sy = window.scrollY, vh = window.innerHeight, max = root.scrollHeight - vh
  const zoom = parseFloat(getComputedStyle(root).zoom) || 1, head = 84 * zoom, view = vh - head - 104 * zoom
  const rails = [...document.querySelectorAll<HTMLElement>('.irf-rail')].filter(r => r.offsetHeight && getComputedStyle(r.querySelector('.irf-stage')!).position === 'sticky')
  if (!rails.length) return []
  const out: number[] = [], loose = new Set<number>()
  const add = (y: number) => { out.push(y); loose.add(Math.round(y)) }
  const free = [...document.querySelectorAll<HTMLElement>('main, footer')].flatMap(m => [...m.querySelectorAll<HTMLElement>(BLOCKS)])
    .filter(e => e.offsetHeight && !rails.some(r => r.contains(e)))
    .map(e => { const b = e.getBoundingClientRect(); return { y: b.top + sy - head, end: b.bottom + sy, h2: e.matches('h1, h2') } }).sort((a, b) => a.y - b.y)
  // Normaler Fluss: so weit blättern, wie alles gelesen ist, am liebsten bis zur nächsten Überschrift, sonst bis zum letzten angeschnittenen Block.
  const flow = (from: number, to: number, first?: number) => {
    const list = free.filter(b => b.y + head >= from - 2 && b.y + head < to)
    if (!list.length && first === undefined) return
    const end = Math.max(0, ...list.map(b => b.end))
    let cur = first ?? list[0].y
    add(cur)
    // Bleibt unter dem Seitenkopf nur ein schmaler Rest, geht der erste Wisch gleich zur ersten Szene.
    if (first === 0 && to < Infinity && end <= head + view * 1.35) return
    while (end > cur + head + view + 8) {
      const near = list.filter(b => b.y > cur + view * .6 && b.y <= cur + view)
      cur = near.find(b => b.h2)?.y ?? near.at(-1)?.y ?? cur + view * .85
      add(cur)
    }
  }
  let from = 0
  rails.forEach((r, k) => {
    const b = r.getBoundingClientRect(), top = b.top + sy, way = b.height - vh - tailOf(r, vh)
    if (!k || top > from + 8) flow(from, top, k ? undefined : 0)
    const scenes = r.querySelectorAll('[data-scene]').length, forms = [...r.querySelectorAll<HTMLElement>('[data-flow]')].reduce((s, e) => s + e.dataset.flow!.split(' ').length, 0)
    if (r.classList.contains('irf-rail--deck')) for (let i = 0; i < scenes; i++) out.push(top + way * i / Math.max(1, scenes - 1))
    else if (scenes) { const n = Math.max(scenes, forms); for (let i = 0; i < n; i++) out.push(top + way * (i + .5) / n) }
    else { const n = Math.max(1, Math.round(way / (vh * .8))); for (let i = 0; i <= n; i++) out.push(top + way * i / n) }
    from = Math.max(from, top + b.height)
  })
  flow(from, Infinity)
  const sorted = [...out.filter(y => y >= 0 && y < max - 40), max].map(Math.round).sort((a, b) => a - b)
  // Eine Stufe im Textfluss entfällt, wenn ihre Nachbarn zusammen schon alles zeigen: zu enge Stufen überspringt der Daumen.
  return sorted.reduce<number[]>((keep, y, i) => {
    const prev = keep.at(-1), next = sorted[i + 1]
    if (prev !== undefined && (y - prev < 24 || loose.has(y) && next !== undefined && next - prev <= view)) return keep
    return [...keep, y]
  }, [])
}

export function useStations(active: boolean) {
  useEffect(() => {
    if (!active || !window.matchMedia('(pointer: coarse)').matches) return
    const root = document.documentElement, box = document.createElement('div')
    box.className = 'irf-stations'
    box.setAttribute('aria-hidden', 'true')
    document.body.append(box)
    let timer = 0, last = '', ys: number[] = [], only = -1, from = 0, startY = 0, startScroll = 0, held = false
    // Hat der Finger eine Richtung, gilt nur noch die nächste Marke dort: kurzer Schubs und langer Schwung landen beide genau eine Stufe weiter.
    const pick = (i: number) => {
      if (i === only) return
      only = i
      for (let k = 0; k < box.children.length; k++) box.children[k].toggleAttribute('data-off', i >= 0 && k !== i)
    }
    const nearest = () => ys.reduce((best, y, i) => Math.abs(y - window.scrollY) < Math.abs(ys[best] - window.scrollY) ? i : best, 0)
    const down = (e: TouchEvent) => { held = true; clearTimeout(timer); from = only >= 0 ? only : nearest(); startY = e.touches[0].clientY; startScroll = window.scrollY }
    const move = (e: TouchEvent) => {
      // Nur wenn sich wirklich die Seite bewegt, nicht ein Fenster darüber oder eine Karte zur Seite.
      if (!ys.length || e.touches.length > 1 || Math.abs(window.scrollY - startScroll) < 6) return
      const dy = startY - e.touches[0].clientY
      if (Math.abs(dy) > 20) pick(Math.min(ys.length - 1, Math.max(0, from + Math.sign(dy))))
      else if (only >= 0) pick(from)
    }
    const up = (e: TouchEvent) => { if (!e.touches.length) { held = false; later() } }
    const lay = () => {
      if (held) return
      if (only >= 0 && Math.abs(window.scrollY - ys[only]) > 6) { later(); return }
      pick(-1)
      ys = stations()
      const zoom = parseFloat(getComputedStyle(root).zoom) || 1, key = ys.join()
      if (key === last) return
      last = key
      while (box.children.length > ys.length) box.lastChild!.remove()
      while (box.children.length < ys.length) box.append(document.createElement('i'))
      ys.forEach((y, i) => { (box.children[i] as HTMLElement).style.top = `${y / zoom}px` })
      root.toggleAttribute('data-stations', ys.length > 0)
    }
    // Erst messen, wenn nichts mehr scrollt: die Adressleiste ändert die Höhe mitten im Wisch.
    function later() { clearTimeout(timer); timer = window.setTimeout(lay, 220) }
    const sizes = new ResizeObserver(later)
    sizes.observe(document.body)
    // Beim Tippen schiebt die Tastatur das Feld ins Bild, da darf nichts einrasten.
    const typing = () => root.toggleAttribute('data-typing', !!document.activeElement?.matches('input, textarea, select'))
    const quiet = { passive: true } as const
    window.addEventListener('touchstart', down, quiet)
    window.addEventListener('touchmove', move, quiet)
    window.addEventListener('touchend', up, quiet)
    window.addEventListener('touchcancel', up, quiet)
    window.addEventListener('resize', later)
    window.addEventListener('scroll', later, { passive: true })
    document.addEventListener('focusin', typing)
    document.addEventListener('focusout', typing)
    later()
    return () => {
      clearTimeout(timer); sizes.disconnect(); box.remove()
      root.removeAttribute('data-stations'); root.removeAttribute('data-typing')
      window.removeEventListener('touchstart', down); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', up); window.removeEventListener('touchcancel', up)
      window.removeEventListener('resize', later); window.removeEventListener('scroll', later)
      document.removeEventListener('focusin', typing); document.removeEventListener('focusout', typing)
    }
  }, [active])
}
