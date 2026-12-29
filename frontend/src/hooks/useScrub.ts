// Scrollposition als weich nachlaufender Regler. Schreibt CSS-Variablen direkt in die [data-scene]-Kinder,
// ohne React-Render pro Bild. pin: stehende Szenen, deck: Kartenfächer, drift: Karten treiben ohne Einrasten, view: Karten im normalen Fluss,
// enter: setzt beim Hereinscrollen nur data-in, die Bewegung läuft als CSS-Übergang und damit unabhängig vom Skript.
import { useEffect, type RefObject } from 'react'

const clamp = (x: number) => Math.min(1, Math.max(0, x))

// Nur schreiben, was sich ändert: jede Variable löst sonst in jedem Bild eine Stilberechnung aus.
const put = (el: HTMLElement, name: string, v: string) => { if (el.style.getPropertyValue(name) !== v) el.style.setProperty(name, v) }

// Nachlauf für Texte und Zeichnungen: kleiner ist weicher. Beide nutzen denselben Wert, damit sie zusammenbleiben.
export const SOFT = 8

// Überlappt die nächste Schiene diese, lösen sich beide Bühnen am selben Platz ab. Dafür bleibt am Ende dieser Weg frei.
export function tailOf(rail: Element, vh: number) {
  const all = [...document.querySelectorAll('.irf-rail')], next = all[all.indexOf(rail) + 1]
  return next && next.getBoundingClientRect().top < rail.getBoundingClientRect().bottom - vh * 0.5 ? vh * 0.5 : 0
}

export function useScrub(ref: RefObject<HTMLElement | null>, mode: 'pin' | 'deck' | 'drift' | 'view' | 'enter') {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    let cur = NaN
    let last = 0
    let items: HTMLElement[] = []
    let tick = 0
    let tail = 0
    const seen: number[] = []

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      // Nach Zeit statt nach Bildern glätten: gleiches Tempo wie FlowCanvas, egal wie schnell das Gerät zeichnet.
      const ease = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) * (mode === 'drift' ? 5 : SOFT))
      last = now
      // Zweimal pro Sekunde neu lesen: die vierte Zahl kommt erst, wenn der Server geantwortet hat.
      if (tick++ % 30 === 0) items = [...el.querySelectorAll<HTMLElement>('[data-scene]')]
      const n = items.length
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      if ((mode === 'pin' || mode === 'deck' || mode === 'drift') && tick % 30 === 1) tail = tailOf(el, vh)
      const target = clamp(-r.top / Math.max(1, r.height - vh - tail))
      cur = Number.isNaN(cur) ? target : Math.abs(target - cur) < 0.0002 ? target : cur + (target - cur) * ease
      items.forEach((it, i) => {
        let on: boolean
        if (mode === 'pin') {
          const seg = cur * n - i
          on = i === Math.min(n - 1, Math.floor(cur * n))
          put(it, '--side', on ? '0' : seg < 0 ? '1' : '-1')
          it.toggleAttribute('data-done', seg >= 1 && !on)
        } else if (mode === 'deck') {
          // Jede Karte rastet kurz vorne ein, bevor die nächste kommt.
          const pos = cur * (n - 1)
          const base = Math.floor(pos)
          const f = clamp((pos - base - 0.25) / 0.5)
          const d = i - (base + f * f * (3 - 2 * f))
          on = Math.abs(d) < 0.5
          put(it, '--d', d.toFixed(4))
          put(it, '--ad', Math.min(3, Math.abs(d)).toFixed(4))
        } else if (mode === 'drift') {
          const pos = cur * (n - 1)
          const d = i - (pos - 0.12 * Math.sin(pos * Math.PI * 2))
          on = Math.abs(d) < 0.5
          put(it, '--d', d.toFixed(4))
          put(it, '--ad', Math.min(3, Math.abs(d)).toFixed(4))
        } else if (mode === 'enter') {
          const b = it.getBoundingClientRect()
          on = b.bottom > 0 && b.top < vh
          if (b.top < vh * 0.78) it.setAttribute('data-in', '')
          else if (b.top > vh) it.removeAttribute('data-in')
        } else {
          const b = it.getBoundingClientRect()
          const goal = clamp((vh * 0.98 - b.top) / (vh * 0.55))
          const t = seen[i] = (seen[i] ?? 0) + (goal - (seen[i] ?? 0)) * ease
          on = b.bottom > 0 && b.top < vh
          put(it, '--t', t.toFixed(3))
        }
        it.toggleAttribute('data-on', on)
      })
    }
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting) raf = requestAnimationFrame(frame)
    }, { rootMargin: '20%' })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [ref, mode])
}

// Seitlich wischen (Finger oder Maus) blättert im Kartenfächer: die Geste scrollt die Seite zur Nachbarkarte.
export function useSwipe(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current
    if (!el || !active) return
    let x = 0
    let y = 0
    let down = false
    const start = (e: PointerEvent) => { down = e.isPrimary; x = e.clientX; y = e.clientY }
    const end = () => { down = false }
    const move = (e: PointerEvent) => {
      const dx = e.clientX - x
      if (!down || Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(e.clientY - y)) return
      down = false
      const last = el.querySelectorAll('[data-scene]').length - 1
      const r = el.getBoundingClientRect()
      const way = r.height - window.innerHeight - tailOf(el, window.innerHeight)
      const goal = Math.min(last, Math.max(0, Math.round(-r.top / way * last) - Math.sign(dx)))
      window.scrollTo({ top: window.scrollY + r.top + way * goal / last, behavior: 'smooth' })
    }
    el.addEventListener('pointerdown', start)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
    return () => {
      el.removeEventListener('pointerdown', start)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', end)
      el.removeEventListener('pointercancel', end)
    }
  }, [ref, active])
}
