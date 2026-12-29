// Querfahrten nur am Desktop, mit CSS-Scroll-Timelines und ohne reduced-motion.
// Der Prerender setzt __RFI_PRERENDER__, damit im Snapshot der ruhige Volltext steht.
import { useState } from 'react'

export function useRails(narrow: boolean) {
  const [ok] = useState(() => typeof window !== 'undefined'
    && !('__RFI_PRERENDER__' in window)
    && CSS.supports('animation-timeline: view()')
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && window.matchMedia('(min-height: 620px)').matches)
  return ok && !narrow
}
