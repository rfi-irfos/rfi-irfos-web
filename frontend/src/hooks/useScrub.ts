// Scrollposition als weich nachlaufender Regler. Schreibt CSS-Variablen direkt in die [data-scene]-Kinder,
// ohne React-Render pro Bild. pin: stehende Szenen, deck: Kartenfächer, view: Karten im normalen Fluss.
import { useEffect, type RefObject } from 'react'

const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function useScrub(ref: RefObject<HTMLElement | null>, mode: 'pin' | 'deck' | 'view') {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    let cur = NaN
    const seen: number[] = []

    const frame = () => {
      raf = requestAnimationFrame(frame)
      // Je Bild neu lesen: die vierte Zahl kommt erst, wenn der Server geantwortet hat.
      const items = [...el.querySelectorAll<HTMLElement>('[data-scene]')]
      const n = items.length
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const target = clamp(-r.top / Math.max(1, r.height - vh))
      cur = Number.isNaN(cur) ? target : cur + (target - cur) * 0.14
      if (mode === 'pin') el.style.setProperty('--t', cur.toFixed(4)) // Gesamtfortschritt für durchlaufende Szenen
      items.forEach((it, i) => {
        let t: number
        let on: boolean
        if (mode === 'pin') {
          const seg = cur * n - i
          on = i === Math.min(n - 1, Math.floor(cur * n))
          t = clamp((seg + 0.15) / 0.85)
          it.style.setProperty('--side', on ? '0' : seg < 0 ? '1' : '-1')
        } else if (mode === 'deck') {
          // Jede Karte rastet kurz vorne ein, bevor die nächste kommt.
          const pos = cur * (n - 1)
          const base = Math.floor(pos)
          const f = clamp((pos - base - 0.25) / 0.5)
          const d = i - (base + f * f * (3 - 2 * f))
          on = Math.abs(d) < 0.5
          t = clamp(1 - (i - pos) - 0.35)
          if (i === 0) t = clamp((vh * 0.6 - r.top) / vh)
          it.style.setProperty('--d', d.toFixed(4))
          it.style.setProperty('--ad', Math.min(3, Math.abs(d)).toFixed(4))
          it.style.zIndex = String(10 - Math.round(Math.abs(d) * 2))
        } else {
          const b = it.getBoundingClientRect()
          const goal = clamp((vh * 0.98 - b.top) / (vh * 0.55))
          t = seen[i] = (seen[i] ?? 0) + (goal - (seen[i] ?? 0)) * 0.14
          on = b.bottom > 0 && b.top < vh
        }
        it.style.setProperty('--t', t.toFixed(4))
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
      const way = r.height - window.innerHeight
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
