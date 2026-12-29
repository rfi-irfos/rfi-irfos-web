// Scroll-Szenen: Desktop mit CSS-Scroll-Timelines, Handy im Hochformat. Nie bei reduced-motion.
// Der Prerender setzt __RFI_PRERENDER__, damit im Snapshot der ruhige Volltext steht.
import { useEffect, useState } from 'react'

const check = (narrow: boolean) => typeof window !== 'undefined'
  && !('__RFI_PRERENDER__' in window)
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  && (narrow || CSS.supports('animation-timeline: view()'))
  && window.innerHeight >= (narrow ? 540 : 620)

export function useRails(narrow: boolean) {
  const [state, set] = useState(() => ({ narrow, ok: check(narrow) }))
  if (state.narrow !== narrow) set({ narrow, ok: check(narrow) })
  // Nur auf neue Breite reagieren (Drehen): die Tastatur ändert bloß die Höhe und darf das Formular nicht neu aufbauen.
  useEffect(() => {
    let w = window.innerWidth
    const onResize = () => { if (window.innerWidth === w) return; w = window.innerWidth; set({ narrow, ok: check(narrow) }) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [narrow])
  return state.ok
}
