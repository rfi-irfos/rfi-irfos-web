// Setzt data-scrolling am <html>, solange gescrollt wird. Kleine Dauer-Animationen (Herzlinie, schwebende Icons, Cursor)
// halten dann an: jede davon erzwingt sonst in jedem Bild ein Neuzeichnen, auch außerhalb des Bildschirms.
import { useEffect } from 'react'

export function useScrollQuiet() {
  useEffect(() => {
    const root = document.documentElement
    let on = false
    let timer = 0
    const rest = () => { on = false; root.removeAttribute('data-scrolling') }
    const onScroll = () => {
      if (!on) { on = true; root.setAttribute('data-scrolling', '') }
      clearTimeout(timer)
      timer = window.setTimeout(rest, 180)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timer); rest() }
  }, [])
}
